import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PrismaModule } from '../../shared/database/prisma.module';
import { CategoriesReadService } from './application/categories-read.service';
import { ProductsReadService } from './application/products-read.service';
import { ProductsWriteService } from './application/products-write.service';
import { PrismaCatalogReadRepository } from './infrastructure/prisma-catalog-read.repository';
import { PrismaProductWriteRepository } from './infrastructure/prisma-product-write.repository';
import { CategoriesController } from './presentation/categories.controller';
import { ProductsReadController } from './presentation/products-read.controller';
import { ProductsWriteController } from './presentation/products-write.controller';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [
    ProductsReadController,
    ProductsWriteController,
    CategoriesController,
  ],
  providers: [
    PrismaCatalogReadRepository,
    PrismaProductWriteRepository,
    ProductsReadService,
    ProductsWriteService,
    CategoriesReadService,
  ],
})
export class ProductsModule {}
