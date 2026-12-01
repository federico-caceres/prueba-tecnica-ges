import { NestFactory } from '@nestjs/core';
import { PrismaClient } from '@prisma/client';
import { AppModule } from '../app.module';
import { PrismaService } from '../shared/database/prisma.service';
import {
  CatalogDataImportOptions,
  CatalogDataImportService,
} from '../modules/catalog/application/catalog-data-import.service';

export type PipelineOptions = CatalogDataImportOptions;

async function withImportService<T>(
  action: (service: CatalogDataImportService) => Promise<T>,
): Promise<T> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  try {
    return await action(app.get(CatalogDataImportService));
  } finally {
    await app.close();
  }
}

export function correctProducts(options: PipelineOptions) {
  // Keep the correction-only command independent from PostgreSQL.
  const prisma = new PrismaClient();
  return new CatalogDataImportService(prisma as PrismaService).correct(options);
}

export function importProducts(options: PipelineOptions) {
  return withImportService((service) => service.import(options));
}

export function syncProducts(options: PipelineOptions) {
  return withImportService((service) => service.synchronize(options));
}
