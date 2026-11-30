import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { CatalogImportValidator } from '../src/modules/catalog/import/catalog-import.validator';

describe('CatalogImportValidator', () => {
  const fixture = (name: string) =>
    readFileSync(join(__dirname, 'fixtures', 'catalog-import', name), 'utf8');
  const validator = new CatalogImportValidator();

  it('acepta archivos validados cuya cantidad de filas coincide con el informe', () => {
    const result = validator.validate(
      fixture('valid.csv'),
      fixture('valid-report.csv'),
    );

    expect(result.records).toHaveLength(1);
    expect(result.reportRows).toBe(1);
  });

  it('rechaza el CSV antes de persistir si el informe registra pendientes', () => {
    expect(() =>
      validator.validate(fixture('valid.csv'), fixture('pending-report.csv')),
    ).toThrow('El informe tiene correcciones pendientes');
  });
});
