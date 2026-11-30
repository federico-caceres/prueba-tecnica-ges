import { SourceRecord } from '../import/csv-correction.service';

export type ProductImportRecord = SourceRecord & { upcProvisional: boolean };

export interface ImportEntityCounts {
  total: number;
  created: number;
  updated: number;
  unchanged: number;
}

export interface CatalogImportSummary {
  processedRows: number;
  provisionalUpcs: number;
  categories: ImportEntityCounts;
  subcategories: ImportEntityCounts;
  products: ImportEntityCounts;
  users: ImportEntityCounts;
}

export interface CatalogImportPort {
  import(records: ProductImportRecord[]): Promise<CatalogImportSummary>;
}
