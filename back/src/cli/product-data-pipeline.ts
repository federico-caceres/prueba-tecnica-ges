import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';
import { ImportCatalogUseCase } from '../modules/catalog/application/import-catalog.use-case';
import { PrismaCatalogRepository } from '../modules/catalog/infrastructure/prisma-catalog.repository';
import { CatalogImportValidator } from '../modules/catalog/import/catalog-import.validator';
import { createApprovedCorrections } from '../modules/catalog/import/approved-corrections';
import { CsvCorrectionService } from '../modules/catalog/import/csv-correction.service';

export interface PipelineOptions {
  version: string;
  input?: string;
  corrected?: string;
  report?: string;
}

export function validateVersion(version: string): void {
  if (!/^[a-zA-Z0-9._-]+$/.test(version)) {
    throw new Error(
      'La versión solo puede contener letras, números, punto, guion y guion bajo.',
    );
  }
}

export async function correctProducts(options: PipelineOptions) {
  validateVersion(options.version);
  const inputPath = resolve(options.input ?? 'data/source/productos.csv');
  const correctedPath = resolve(
    options.corrected ?? `data/corrected/productos-${options.version}.csv`,
  );
  const reportPath = resolve(
    options.report ??
      `data/corrections/productos-${options.version}-report.csv`,
  );
  const source = await readFile(inputPath, 'utf8');
  const service = new CsvCorrectionService();
  const result = service.prepare(source, createApprovedCorrections(source));
  await mkdir(resolve('data/corrections'), { recursive: true });
  await mkdir(resolve('data/corrected'), { recursive: true });
  await writeFile(reportPath, service.toReportCsv(result.report), 'utf8');
  if (result.loadable)
    await writeFile(correctedPath, service.toCsv(result.records), 'utf8');
  return {
    version: options.version,
    sourceRows: result.sourceRows,
    correctedRows: result.correctedRows,
    consolidatedRows: result.consolidatedRows,
    pendingRows: result.pendingRows,
    loadable: result.loadable,
    report: reportPath,
    correctedCsv: result.loadable ? correctedPath : null,
  };
}

export async function importProducts(options: PipelineOptions) {
  validateVersion(options.version);
  const inputPath = resolve(
    options.corrected ?? `data/corrected/productos-${options.version}.csv`,
  );
  const reportPath = resolve(
    options.report ??
      `data/corrections/productos-${options.version}-report.csv`,
  );
  const reportCsv = await readFile(reportPath, 'utf8');
  const validator = new CatalogImportValidator();
  validator.validateReport(reportCsv);
  const { records, reportRows } = validator.validate(
    await readFile(inputPath, 'utf8'),
    reportCsv,
  );
  const prisma = new PrismaClient();
  try {
    await prisma.$connect();
    const result = await new ImportCatalogUseCase(
      new PrismaCatalogRepository(prisma),
    ).execute(records);
    return { version: options.version, reportRows, ...result };
  } finally {
    await prisma.$disconnect();
  }
}
