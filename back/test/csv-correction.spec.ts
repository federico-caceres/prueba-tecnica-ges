import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CorrectionDecision,
  CsvCorrectionService,
  SOURCE_COLUMNS,
} from '../src/modules/catalog/import/csv-correction.service';
import { CatalogImportValidator } from '../src/modules/catalog/import/catalog-import.validator';

const validRow = [
  '10',
  'Producto de prueba',
  '012345678901',
  'CAT',
  'CAT-SUB',
  '2025-11-26T17:03:38Z',
  '2025-11-30T17:03:38Z',
  'usuario1',
  'usuario2',
];

function csv(...rows: string[][]): string {
  return [SOURCE_COLUMNS.join(','), ...rows.map((row) => row.join(','))].join(
    '\n',
  );
}

describe('CsvCorrectionService', () => {
  const service = new CsvCorrectionService();
  const fixture = (name: string) =>
    readFileSync(join(__dirname, 'fixtures', 'csv-correction', name), 'utf8');

  it('acepta una fila válida y mantiene el UPC textual de 12 dígitos', () => {
    const result = service.prepare(fixture('valid.csv'));

    expect(result.loadable).toBe(true);
    expect(result.records).toHaveLength(1);
    expect(result.records[0].UpcCode).toBe('012345678901');
    expect(result.sourceRows).toBe(1);
  });

  it('bloquea un UPC inválido hasta que exista una decisión aprobada', () => {
    const invalidCsv = fixture('invalid-upc.csv');
    const blocked = service.prepare(invalidCsv);
    const approved: CorrectionDecision[] = [
      {
        sourceRow: 2,
        action: 'set_field',
        field: 'UpcCode',
        value: '000000012345',
        reason: 'Valor confirmado contra la fuente oficial revisada.',
        status: 'approved',
      },
    ];
    const corrected = service.prepare(invalidCsv, approved);

    expect(blocked.loadable).toBe(false);
    expect(corrected.loadable).toBe(true);
    expect(corrected.records[0].UpcCode).toBe('000000012345');
    expect(corrected.report.some((entry) => entry.status === 'corrected')).toBe(
      true,
    );
  });

  it('contabiliza una fila con columnas desplazadas como pendiente', () => {
    const result = service.prepare(fixture('malformed-columns.csv'));

    expect(result.loadable).toBe(false);
    expect(result.sourceRows).toBe(1);
    expect(result.pendingRows).toBe(1);
    expect(result.report[0].sourceRow).toBe(2);
  });

  it('corrige una fila de columnas desplazadas solo con reemplazo aprobado', () => {
    const approved: CorrectionDecision[] = [
      {
        sourceRow: 2,
        action: 'replace_record',
        record: {
          Id: '10',
          UpcDescription: 'Descripción confirmada, pack 2',
          UpcCode: '012345678901',
          CategoryCode: 'CAT',
          SubCategoryCode: 'CAT-SUB',
          DateAdded: '2025-11-26T17:03:38Z',
          UpdatedDate: '2025-11-30T17:03:38Z',
          AddedBy: 'usuario1',
          ModifiedBy: 'usuario2',
        },
        reason:
          'Corrección de fixture aprobada para probar el reemplazo completo.',
        status: 'approved',
      },
    ];
    const result = service.prepare(fixture('malformed-columns.csv'), approved);

    expect(result.loadable).toBe(true);
    expect(result.records[0].UpcDescription).toBe(
      'Descripción confirmada, pack 2',
    );
  });

  it('consolida una fila repetida que es idéntica en todas sus columnas', () => {
    const result = service.prepare(fixture('duplicate-identical.csv'));

    expect(result.loadable).toBe(true);
    expect(result.sourceRows).toBe(2);
    expect(result.correctedRows).toBe(1);
    expect(result.consolidatedRows).toBe(1);
    expect(result.records).toHaveLength(1);
  });

  it('acepta comas que están correctamente entrecomilladas en una descripción', () => {
    const result = service.prepare(fixture('quoted-comma.csv'));

    expect(result.loadable).toBe(true);
    expect(result.records[0].UpcDescription).toBe('Producto, edición especial');
  });

  it('bloquea UPC repetido con registros diferentes', () => {
    const different = [...validRow];
    different[1] = 'Otro producto';
    const result = service.prepare(csv(validRow, different));

    expect(result.loadable).toBe(false);
    expect(result.pendingRows).toBe(2);
    expect(
      result.report.filter((entry) => entry.field === 'UpcCode'),
    ).toHaveLength(2);
  });

  it('bloquea cuando una subcategoría aparece bajo categorías distintas', () => {
    const differentCategory = [...validRow];
    differentCategory[0] = '11';
    differentCategory[2] = '112345678901';
    differentCategory[3] = 'OTRA';
    const result = service.prepare(csv(validRow, differentCategory));

    expect(result.loadable).toBe(false);
    expect(result.pendingRows).toBe(2);
    expect(
      result.report.some((entry) => entry.field === 'SubCategoryCode'),
    ).toBe(true);
  });

  it('no trata una categoría vacía como una asociación alternativa válida', () => {
    const valid = [...validRow];
    valid[3] = 'LIM';
    valid[4] = 'LIM-PAP';
    const missingCategory = [...valid];
    missingCategory[0] = '11';
    missingCategory[2] = '112345678901';
    missingCategory[3] = '';
    const result = service.prepare(csv(valid, missingCategory));

    expect(result.pendingRows).toBe(1);
    expect(result.report.filter((entry) => entry.status === 'pending')).toEqual(
      [expect.objectContaining({ sourceId: '11', field: 'CategoryCode' })],
    );
  });

  it('solo entrega al cargador un CSV válido con informe sin pendientes', () => {
    const correction = service.prepare(csv(validRow));
    const validator = new CatalogImportValidator(service);
    const validated = validator.validate(
      service.toCsv(correction.records),
      service.toReportCsv(correction.report),
    );

    expect(validated.records).toHaveLength(1);
    expect(() =>
      validator.validate(
        service.toCsv(correction.records),
        service.toReportCsv([
          {
            sourceRow: 2,
            sourceId: '10',
            field: 'UpcCode',
            originalValue: 'bad',
            correctedValue: '',
            status: 'pending',
            reason: 'Debe aprobarse.',
          },
        ]),
      ),
    ).toThrow('El informe tiene correcciones pendientes');
  });

  it('rechaza un informe que no contabiliza todas las filas fuente', () => {
    const correction = service.prepare(csv(validRow));
    const secondRow = [...validRow];
    secondRow[0] = '11';
    secondRow[2] = '112345678901';
    const correctedCsv = service.toCsv(
      service.prepare(csv(validRow, secondRow)).records,
    );

    expect(() =>
      new CatalogImportValidator(service).validate(
        correctedCsv,
        service.toReportCsv(correction.report),
      ),
    ).toThrow('no coincide con las filas contabilizadas');
  });
});
