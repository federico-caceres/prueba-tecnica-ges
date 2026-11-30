import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';
import {
  ProductReadView,
  productRelations,
  toProductReadView,
} from './prisma-catalog-read.repository';

export interface ProductWriteData {
  upc: bigint;
  description: string;
  subcategoryId: string;
  dateAdded: Date;
  sourceUpdatedAt: Date;
  addedBy: string | null;
  modifiedBy: string | null;
  upcProvisional: boolean;
}

@Injectable()
export class PrismaProductWriteRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      select: { id: true, upc: true, upcProvisional: true },
    });
  }

  findByUpc(upc: bigint) {
    return this.prisma.product.findUnique({
      where: { upc },
      select: { id: true },
    });
  }

  findSubcategoryId(
    categoryCode: string,
    subCategoryCode: string,
  ): Promise<{ id: string } | null> {
    return this.prisma.subcategory.findFirst({
      where: {
        code: subCategoryCode,
        category: { code: categoryCode },
      },
      select: { id: true },
    });
  }

  async create(data: ProductWriteData): Promise<ProductReadView> {
    const product = await this.prisma.product.create({
      data,
      include: productRelations,
    });
    return toProductReadView(product);
  }

  async update(id: string, data: ProductWriteData): Promise<ProductReadView> {
    const product = await this.prisma.product.update({
      where: { id },
      data,
      include: productRelations,
    });
    return toProductReadView(product);
  }

  async delete(id: string): Promise<void> {
    await this.prisma.product.delete({ where: { id } });
  }

  isUniqueConstraintError(error: unknown): boolean {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    );
  }
}
