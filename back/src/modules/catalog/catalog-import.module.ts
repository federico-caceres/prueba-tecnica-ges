import { Module } from '@nestjs/common';
import { PrismaModule } from '../../shared/database/prisma.module';
import { CatalogDataImportService } from './application/catalog-data-import.service';
import { CatalogImportController } from './presentation/catalog-import.controller';

@Module({
  imports: [PrismaModule],
  controllers: [CatalogImportController],
  providers: [CatalogDataImportService],
  exports: [CatalogDataImportService],
})
export class CatalogImportModule {}
