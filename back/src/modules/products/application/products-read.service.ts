import { Injectable, NotFoundException } from '@nestjs/common';
import {
  PrismaCatalogReadRepository,
  ProductReadView,
} from '../infrastructure/prisma-catalog-read.repository';

@Injectable()
export class ProductsReadService {
  constructor(private readonly catalog: PrismaCatalogReadRepository) {}

  list(): Promise<ProductReadView[]> {
    return this.catalog.findProducts();
  }

  async getById(id: string): Promise<ProductReadView> {
    const product = await this.catalog.findProductById(id);
    if (!product) throw new NotFoundException('No existe el producto solicitado.');
    return product;
  }
}
