import {
  CatalogImportPort,
  CatalogImportSummary,
  ProductImportRecord,
} from './catalog-import.port';

export class ImportCatalogUseCase {
  constructor(private readonly catalogImport: CatalogImportPort) {}

  execute(records: ProductImportRecord[]): Promise<CatalogImportSummary> {
    if (records.length === 0) {
      throw new Error('No hay productos válidos para importar.');
    }

    return this.catalogImport.import(records);
  }
}
