import { Injectable } from '@nestjs/common';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { PrismaCatalogRepository } from '../infrastructure/prisma-catalog.repository';
import { CatalogImportValidator } from '../import/catalog-import.validator';
import { createApprovedCorrections } from '../import/approved-corrections';
import { CsvCorrectionService } from '../import/csv-correction.service';
import { ImportCatalogUseCase } from './import-catalog.use-case';
import { PrismaService } from '../../../shared/database/prisma.service';

export interface CatalogDataImportOptions {
  version: string;
  input?: string;
  corrected?: string;
  report?: string;
}

export function validateImportVersion(version: string): void {
  if (!/^[a-zA-Z0-9._-]+$/.test(version)) {
    throw new Error(
      'La versión solo puede contener letras, números, punto, guion y guion bajo.',
    );
  }
}

@Injectable()
export class CatalogDataImportService {
  constructor(private readonly prisma: PrismaService) {}

  async synchronize(options: CatalogDataImportOptions) {
    const correction = await this.correct(options);
    if (!correction.loadable) return { correction, import: null };
    const imported = await this.import({
      version: options.version,
      corrected: correction.correctedCsv!,
      report: correction.report,
    });
    return { correction, import: imported };
  }

  async synchronizeCsv(source: string, version = 'v1') {
    validateImportVersion(version);
    const correction = await this.correctSource(source, version);
    if (!correction.loadable) return { correction, import: null };
    const imported = await this.import({
      version,
      corrected: correction.correctedCsv!,
      report: correction.report,
    });
    return { correction, import: imported };
  }

  async correct(options: CatalogDataImportOptions) {
    validateImportVersion(options.version);
    const inputPath = resolve(options.input ?? 'data/source/productos.csv');
    const correctedPath = resolve(
      options.corrected ?? `data/corrected/productos-${options.version}.csv`,
    );
    const reportPath = resolve(
      options.report ?? `data/corrections/productos-${options.version}-report.csv`,
    );
    const source = await readFile(inputPath, 'utf8');
    return this.correctSource(source, options.version, correctedPath, reportPath);
  }

  private async correctSource(
    source: string,
    version: string,
    correctedPath = resolve(`data/corrected/productos-${version}.csv`),
    reportPath = resolve(`data/corrections/productos-${version}-report.csv`),
  ) {
    const service = new CsvCorrectionService();
    const result = service.prepare(source, createApprovedCorrections(source));
    await mkdir(resolve('data/corrections'), { recursive: true });
    await mkdir(resolve('data/corrected'), { recursive: true });
    await writeFile(reportPath, service.toReportCsv(result.report), 'utf8');
    if (result.loadable) {
      await writeFile(correctedPath, service.toCsv(result.records), 'utf8');
    }
    return {
      version,
      sourceRows: result.sourceRows,
      correctedRows: result.correctedRows,
      consolidatedRows: result.consolidatedRows,
      pendingRows: result.pendingRows,
      loadable: result.loadable,
      report: reportPath,
      correctedCsv: result.loadable ? correctedPath : null,
    };
  }

  async import(options: CatalogDataImportOptions) {
    validateImportVersion(options.version);
    const inputPath = resolve(
      options.corrected ?? `data/corrected/productos-${options.version}.csv`,
    );
    const reportPath = resolve(
      options.report ?? `data/corrections/productos-${options.version}-report.csv`,
    );
    const reportCsv = await readFile(reportPath, 'utf8');
    const validator = new CatalogImportValidator();
    validator.validateReport(reportCsv);
    const { records, reportRows } = validator.validate(
      await readFile(inputPath, 'utf8'),
      reportCsv,
    );
    const result = await new ImportCatalogUseCase(
      new PrismaCatalogRepository(this.prisma),
    ).execute(records);
    return { version: options.version, reportRows, ...result };
  }
}
