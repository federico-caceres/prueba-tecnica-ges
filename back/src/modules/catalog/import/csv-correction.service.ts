import { parse } from 'csv-parse/sync';
import { stringify } from 'csv-stringify/sync';

export const SOURCE_COLUMNS = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
  'AddedBy',
  'ModifiedBy',
] as const;

export type SourceColumn = (typeof SOURCE_COLUMNS)[number];
export type SourceRecord = Record<SourceColumn, string>;

export interface CorrectionDecision {
  sourceRow: number;
  action: 'set_field' | 'replace_record';
  field?: SourceColumn;
  value?: string;
  record?: Partial<SourceRecord>;
  reason: string;
  status: 'approved';
}

export interface CorrectionReportEntry {
  sourceRow: number;
  sourceId: string;
  field: string;
  originalValue: string;
  correctedValue: string;
  status: 'corrected' | 'consolidated_duplicate' | 'pending';
  reason: string;
}

export interface CorrectionResult {
  sourceRows: number;
  correctedRows: number;
  consolidatedRows: number;
  pendingRows: number;
  loadable: boolean;
  records: SourceRecord[];
  report: CorrectionReportEntry[];
}

const REQUIRED_COLUMNS: SourceColumn[] = [
  'Id',
  'UpcDescription',
  'UpcCode',
  'CategoryCode',
  'SubCategoryCode',
  'DateAdded',
  'UpdatedDate',
];

export class CsvCorrectionService {
  prepare(
    source: string,
    decisions: CorrectionDecision[] = [],
  ): CorrectionResult {
    const parsedRows = parse(source, {
      bom: true,
      skip_empty_lines: true,
      relax_column_count: true,
    }) as string[][];

    if (parsedRows.length === 0) {
      throw new Error('El archivo CSV está vacío.');
    }

    const header = parsedRows[0];
    if (
      header.length !== SOURCE_COLUMNS.length ||
      header.some((value, i) => value !== SOURCE_COLUMNS[i])
    ) {
      throw new Error(
        `El encabezado CSV no coincide con el esperado: ${SOURCE_COLUMNS.join(',')}`,
      );
    }

    const rows = parsedRows.slice(1).map((cells, index) => ({
      sourceRow: index + 2,
      cells,
    }));
    const result: CorrectionResult = {
      sourceRows: rows.length,
      correctedRows: 0,
      consolidatedRows: 0,
      pendingRows: 0,
      loadable: false,
      records: [],
      report: [],
    };

    const decisionsByRow = this.indexDecisions(
      decisions,
      rows.map((row) => row.sourceRow),
    );
    const working: Array<{ sourceRow: number; record: SourceRecord }> = [];

    for (const row of rows) {
      const rowDecisions = decisionsByRow.get(row.sourceRow) ?? [];
      const original = this.toRecord(row.cells);
      const replacement = rowDecisions.find(
        (decision) => decision.action === 'replace_record',
      );

      if (row.cells.length !== SOURCE_COLUMNS.length && !replacement) {
        result.report.push({
          sourceRow: row.sourceRow,
          sourceId: original?.Id ?? '',
          field: '*',
          originalValue: JSON.stringify(row.cells),
          correctedValue: '',
          status: 'pending',
          reason: `La fila tiene ${row.cells.length} columnas; se esperaban ${SOURCE_COLUMNS.length}. Requiere una corrección aprobada.`,
        });
        continue;
      }

      let record = replacement
        ? this.completeRecord(replacement.record ?? {})
        : (original as SourceRecord);

      for (const decision of rowDecisions) {
        if (
          decision.action === 'set_field' &&
          decision.field &&
          decision.value !== undefined
        ) {
          const before = record[decision.field];
          record = { ...record, [decision.field]: decision.value };
          result.report.push({
            sourceRow: row.sourceRow,
            sourceId: record.Id,
            field: decision.field,
            originalValue: before,
            correctedValue: decision.value,
            status: 'corrected',
            reason: decision.reason,
          });
        } else if (decision.action === 'replace_record') {
          result.report.push({
            sourceRow: row.sourceRow,
            sourceId: record.Id,
            field: '*',
            originalValue: JSON.stringify(row.cells),
            correctedValue: JSON.stringify(record),
            status: 'corrected',
            reason: decision.reason,
          });
        }
      }

      working.push({ sourceRow: row.sourceRow, record });
    }

    const invalidRows = new Set<number>();
    for (const row of working) {
      for (const column of REQUIRED_COLUMNS) {
        if (!row.record[column] || row.record[column].trim().length === 0) {
          this.addPending(
            result,
            invalidRows,
            row,
            column,
            'Campo obligatorio vacío.',
          );
        }
      }
      for (const column of ['CategoryCode', 'SubCategoryCode'] as const) {
        if (row.record[column].trim() !== row.record[column]) {
          this.addPending(
            result,
            invalidRows,
            row,
            column,
            'El código de clasificación contiene espacios sobrantes; requiere corrección explícita.',
          );
        }
        if (row.record[column].length > 32) {
          this.addPending(
            result,
            invalidRows,
            row,
            column,
            'El código de clasificación supera el máximo de 32 caracteres.',
          );
        }
      }
      if (!/^\d{12}$/.test(row.record.UpcCode)) {
        this.addPending(
          result,
          invalidRows,
          row,
          'UpcCode',
          'El UPC debe contener exactamente 12 dígitos, sin espacios ni notación científica.',
        );
      }
      for (const column of ['DateAdded', 'UpdatedDate'] as const) {
        if (!this.isUtcIsoDate(row.record[column])) {
          this.addPending(
            result,
            invalidRows,
            row,
            column,
            'La fecha debe ser UTC ISO 8601 con formato YYYY-MM-DDTHH:mm:ssZ.',
          );
        }
      }
      const sourceId = Number(row.record.Id);
      if (
        !/^\d+$/.test(row.record.Id) ||
        !Number.isInteger(sourceId) ||
        sourceId < -2_147_483_648 ||
        sourceId > 2_147_483_647
      ) {
        this.addPending(
          result,
          invalidRows,
          row,
          'Id',
          'El Id de origen debe conservar un valor entero.',
        );
      }
    }

    const duplicateGroups = this.groupBy(working, (row) => row.record.UpcCode);
    const consolidated = new Set<number>();
    for (const group of duplicateGroups.values()) {
      if (group.length < 2) continue;
      const first = group[0].record;
      const identical = group.every((row) =>
        this.recordsEqual(first, row.record),
      );
      if (identical) {
        if (group.every((row) => !invalidRows.has(row.sourceRow))) {
          for (const duplicate of group.slice(1)) {
            consolidated.add(duplicate.sourceRow);
            result.report.push({
              sourceRow: duplicate.sourceRow,
              sourceId: duplicate.record.Id,
              field: 'UpcCode',
              originalValue: duplicate.record.UpcCode,
              correctedValue: first.UpcCode,
              status: 'consolidated_duplicate',
              reason: `Fila idéntica consolidada con la fila ${group[0].sourceRow}.`,
            });
          }
        }
      } else {
        for (const conflicting of group) {
          this.addPending(
            result,
            invalidRows,
            conflicting,
            'UpcCode',
            'El mismo UPC identifica filas con datos distintos; requiere una decisión aprobada.',
          );
        }
      }
    }

    const subcategoryGroups = this.groupBy(
      working.filter((row) => !consolidated.has(row.sourceRow)),
      (row) => row.record.SubCategoryCode,
    );
    for (const [code, group] of subcategoryGroups) {
      const categories = new Set(
        group.map((row) => row.record.CategoryCode).filter(Boolean),
      );
      if (code && categories.size > 1) {
        for (const row of group) {
          this.addPending(
            result,
            invalidRows,
            row,
            'SubCategoryCode',
            `La subcategoría ${code} aparece asociada a más de una categoría: ${[...categories].join(', ')}.`,
          );
        }
      }
    }

    const accepted = working.filter(
      (row) =>
        !invalidRows.has(row.sourceRow) && !consolidated.has(row.sourceRow),
    );
    result.records = accepted.map((row) => row.record);
    result.correctedRows = accepted.length;
    result.consolidatedRows = consolidated.size;
    result.pendingRows = new Set(
      result.report
        .filter((entry) => entry.status === 'pending')
        .map((entry) => entry.sourceRow),
    ).size;

    const rowsAlreadyReported = new Set(
      result.report.map((entry) => entry.sourceRow),
    );
    for (const row of accepted) {
      if (!rowsAlreadyReported.has(row.sourceRow)) {
        result.report.push({
          sourceRow: row.sourceRow,
          sourceId: row.record.Id,
          field: '',
          originalValue: '',
          correctedValue: '',
          status: 'corrected',
          reason: 'Fila válida; se conserva sin cambios.',
        });
      }
    }

    result.loadable =
      result.pendingRows === 0 &&
      result.sourceRows === result.correctedRows + result.consolidatedRows;
    return result;
  }

  toCsv(records: SourceRecord[]): string {
    return stringify(records, {
      header: true,
      columns: [...SOURCE_COLUMNS],
      record_delimiter: '\n',
    });
  }

  toReportCsv(report: CorrectionReportEntry[]): string {
    return stringify(report, {
      header: true,
      columns: [
        'sourceRow',
        'sourceId',
        'field',
        'originalValue',
        'correctedValue',
        'status',
        'reason',
      ],
      record_delimiter: '\n',
    });
  }

  private indexDecisions(
    decisions: CorrectionDecision[],
    rowNumbers: number[],
  ) {
    const knownRows = new Set(rowNumbers);
    const byRow = new Map<number, CorrectionDecision[]>();
    const fieldsByRow = new Map<number, Set<string>>();
    for (const decision of decisions) {
      if (
        !Number.isInteger(decision.sourceRow) ||
        decision.status !== 'approved' ||
        typeof decision.reason !== 'string' ||
        !decision.reason.trim()
      ) {
        throw new Error(
          `La decisión de la fila ${decision.sourceRow} debe estar aprobada y documentar su motivo.`,
        );
      }
      if (!knownRows.has(decision.sourceRow)) {
        throw new Error(
          `La decisión hace referencia a una fila inexistente: ${decision.sourceRow}.`,
        );
      }
      if (!['set_field', 'replace_record'].includes(decision.action)) {
        throw new Error(
          `Acción de corrección desconocida en la fila ${decision.sourceRow}.`,
        );
      }
      if (
        decision.action === 'set_field' &&
        (!decision.field ||
          !SOURCE_COLUMNS.includes(decision.field) ||
          typeof decision.value !== 'string')
      ) {
        throw new Error(
          `La decisión set_field de la fila ${decision.sourceRow} requiere field y value.`,
        );
      }
      if (decision.action === 'replace_record') {
        if (!decision.record || typeof decision.record !== 'object') {
          throw new Error(
            `La decisión replace_record de la fila ${decision.sourceRow} requiere record.`,
          );
        }
        for (const [field, value] of Object.entries(decision.record)) {
          if (
            !SOURCE_COLUMNS.includes(field as SourceColumn) ||
            typeof value !== 'string'
          ) {
            throw new Error(
              `La decisión replace_record de la fila ${decision.sourceRow} contiene un campo inválido: ${field}.`,
            );
          }
        }
      }
      const fields = fieldsByRow.get(decision.sourceRow) ?? new Set<string>();
      const decisionKey =
        decision.action === 'replace_record' ? '*' : decision.field!;
      if (
        fields.has(decisionKey) ||
        (decisionKey === '*' && fields.size > 0) ||
        fields.has('*')
      ) {
        throw new Error(
          `Hay más de una decisión para el mismo campo en la fila ${decision.sourceRow}.`,
        );
      }
      fields.add(decisionKey);
      fieldsByRow.set(decision.sourceRow, fields);
      byRow.set(decision.sourceRow, [
        ...(byRow.get(decision.sourceRow) ?? []),
        decision,
      ]);
    }
    return byRow;
  }

  private toRecord(cells: string[]): SourceRecord | undefined {
    if (cells.length !== SOURCE_COLUMNS.length) return undefined;
    return Object.fromEntries(
      SOURCE_COLUMNS.map((column, index) => [column, cells[index]]),
    ) as SourceRecord;
  }

  private completeRecord(record: Partial<SourceRecord>): SourceRecord {
    return Object.fromEntries(
      SOURCE_COLUMNS.map((column) => [column, record[column] ?? '']),
    ) as SourceRecord;
  }

  private addPending(
    result: CorrectionResult,
    invalidRows: Set<number>,
    row: { sourceRow: number; record: SourceRecord },
    field: string,
    reason: string,
  ) {
    invalidRows.add(row.sourceRow);
    result.report.push({
      sourceRow: row.sourceRow,
      sourceId: row.record.Id,
      field,
      originalValue: row.record[field as SourceColumn] ?? '',
      correctedValue: '',
      status: 'pending',
      reason,
    });
  }

  private groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
    const groups = new Map<string, T[]>();
    for (const row of rows) {
      const value = key(row);
      if (!value) continue;
      groups.set(value, [...(groups.get(value) ?? []), row]);
    }
    return groups;
  }

  private recordsEqual(first: SourceRecord, second: SourceRecord): boolean {
    return SOURCE_COLUMNS.every((column) => first[column] === second[column]);
  }

  private isUtcIsoDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(value)) return false;
    const date = new Date(value);
    return (
      !Number.isNaN(date.getTime()) &&
      date.toISOString() === value.replace(/Z$/, '.000Z')
    );
  }
}
