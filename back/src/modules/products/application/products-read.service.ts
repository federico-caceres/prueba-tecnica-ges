import { Injectable, NotFoundException } from '@nestjs/common';
import {
  PrismaCatalogReadRepository,
  ProductPageReadView,
  ProductReadView,
} from '../infrastructure/prisma-catalog-read.repository';

@Injectable()
export class ProductsReadService {
  constructor(private readonly catalog: PrismaCatalogReadRepository) {}

  list(page = 1, pageSize = 5): Promise<ProductPageReadView> {
    return this.catalog.findProducts(page, pageSize);
  }

  isUpcAvailable(upcCode: string, excludeProductId?: string): Promise<boolean> {
    return this.catalog.isUpcAvailable(BigInt(upcCode), excludeProductId);
  }

  async getById(id: string): Promise<ProductReadView> {
    const product = await this.catalog.findProductById(id);
    if (!product) throw new NotFoundException('No existe el producto solicitado.');
    return product;
  }
}
