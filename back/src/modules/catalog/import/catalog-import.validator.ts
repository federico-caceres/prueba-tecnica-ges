import { parse } from 'csv-parse/sync';
import {
  CsvCorrectionService,
  CorrectionReportEntry,
  SourceRecord,
} from './csv-correction.service';
import { ProductImportRecord } from '../application/catalog-import.port';

export interface ValidatedCatalogFile {
  records: ProductImportRecord[];
  reportRows: number;
}

export class CatalogImportValidator {
  constructor(private readonly csvService = new CsvCorrectionService()) {}

  validateReport(reportCsv: string): CorrectionReportEntry[] {
    const report = parse(reportCsv, {
      bom: true,
      columns: true,
      skip_empty_lines: true,
    }) as CorrectionReportEntry[];

    if (report.length === 0) {
      throw new Error(
        'El informe de corrección está vacío o no contiene encabezados.',
      );
    }

    const pending = report.filter((entry) => entry.status === 'pending');
    if (pending.length > 0) {
      const locations = pending
        .slice(0, 10)
        .map(
          (entry) =>
            `fila ${entry.sourceRow} (${entry.field}): ${entry.reason}`,
        )
        .join('; ');
      throw new Error(`El informe tiene correcciones pendientes: ${locations}`);
    }
    if (
      report.some(
        (entry) =>
          !['corrected', 'consolidated_duplicate'].includes(entry.status),
      )
    ) {
      throw new Error(
        'El informe contiene un estado de corrección desconocido.',
      );
    }

    const sourceRows = new Set<number>();
    for (const entry of report) {
      const sourceRow = Number(entry.sourceRow);
      if (!Number.isInteger(sourceRow) || sourceRow < 2) {
        throw new Error(
          'El informe contiene una posición de fila de origen inválida.',
        );
      }
      sourceRows.add(sourceRow);
    }

    const expectedSourceRowCount = sourceRows.size + 1;
    for (
      let sourceRow = 2;
      sourceRow <= expectedSourceRowCount;
      sourceRow += 1
    ) {
      if (!sourceRows.has(sourceRow)) {
        throw new Error(
          `El informe no contabiliza la fila de origen ${sourceRow}.`,
        );
      }
    }

    return report;
  }

  validate(correctedCsv: string, reportCsv: string): ValidatedCatalogFile {
    const report = this.validateReport(reportCsv);
    const result = this.csvService.prepare(correctedCsv);
    if (!result.loadable) {
      throw new Error(
        `El CSV corregido no pasa validación independiente: ${result.pendingRows} filas pendientes.`,
      );
    }
    if (result.consolidatedRows > 0) {
      throw new Error(
        'El CSV corregido todavía contiene filas duplicadas idénticas.',
      );
    }

    const sourceRows = new Set(report.map((entry) => Number(entry.sourceRow)));
    const correctedSourceRows = new Set(
      report
        .filter((entry) => entry.status === 'corrected')
        .map((entry) => Number(entry.sourceRow)),
    );
    const consolidatedSourceRows = new Set(
      report
        .filter((entry) => entry.status === 'consolidated_duplicate')
        .map((entry) => Number(entry.sourceRow)),
    );
    const correctedRowsInSourceOrder = [...correctedSourceRows].sort(
      (first, second) => first - second,
    );
    const provisionalSourceRows = new Set(
      report
        .filter(
          (entry) =>
            entry.status === 'corrected' &&
            entry.field === 'UpcCode' &&
            entry.reason.startsWith('UPC provisional interno:'),
        )
        .map((entry) => Number(entry.sourceRow)),
    );

    if (
      correctedSourceRows.size !== result.sourceRows ||
      sourceRows.size !== result.sourceRows + consolidatedSourceRows.size
    ) {
      throw new Error(
        'La cantidad de filas del CSV corregido no coincide con las filas contabilizadas en el informe.',
      );
    }

    const records = result.records.map((record, index) => ({
      ...record,
      upcProvisional: provisionalSourceRows.has(
        correctedRowsInSourceOrder[index],
      ),
    }));

    return { records, reportRows: report.length };
  }
}
