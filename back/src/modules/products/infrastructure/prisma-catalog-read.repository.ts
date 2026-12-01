import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';

export const productRelations = {
  subcategory: { include: { category: true } },
} satisfies Prisma.ProductInclude;

export type PersistedProduct = Prisma.ProductGetPayload<{
  include: typeof productRelations;
}>;

export interface ProductReadView {
  id: string;
  upcCode: string;
  upcProvisional: boolean;
  upcDescription: string;
  category: { code: string; name: string };
  subcategory: { code: string; name: string };
  sourceId: number | null;
  dateAdded: string;
  updatedDate: string;
  addedBy: string | null;
  modifiedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductPageReadView {
  items: ProductReadView[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface CategoryReadView {
  id: string;
  code: string;
  name: string;
}

export interface SubcategoryReadView {
  id: string;
  code: string;
  name: string;
  categoryCode: string;
}

export function toProductReadView(product: PersistedProduct): ProductReadView {
  return {
    id: product.id,
    upcCode: product.upc.toString().padStart(12, '0'),
    upcProvisional: product.upcProvisional,
    upcDescription: product.description,
    category: {
      code: product.subcategory.category.code,
      name: product.subcategory.category.name,
    },
    subcategory: {
      code: product.subcategory.code,
      name: product.subcategory.name,
    },
    sourceId: product.sourceId,
    dateAdded: product.dateAdded.toISOString(),
    updatedDate: product.sourceUpdatedAt.toISOString(),
    addedBy: product.addedBy,
    modifiedBy: product.modifiedBy,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

@Injectable()
export class PrismaCatalogReadRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findProducts(page: number, pageSize: number): Promise<ProductPageReadView> {
    const [products, total] = await Promise.all([
      this.prisma.product.findMany({
        include: productRelations,
        orderBy: [{ description: 'asc' }, { id: 'asc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.product.count(),
    ]);
    return {
      items: products.map(toProductReadView),
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findProductById(id: string): Promise<ProductReadView | null> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: productRelations,
    });
    return product ? toProductReadView(product) : null;
  }

  async isUpcAvailable(upc: bigint, excludeProductId?: string): Promise<boolean> {
    const product = await this.prisma.product.findUnique({
      where: { upc },
      select: { id: true },
    });
    return !product || product.id === excludeProductId;
  }

  findCategories(): Promise<CategoryReadView[]> {
    return this.prisma.category.findMany({
      select: { id: true, code: true, name: true },
      orderBy: { code: 'asc' },
    });
  }

  async findSubcategoriesByCategoryCode(
    categoryCode: string,
  ): Promise<SubcategoryReadView[]> {
    const subcategories = await this.prisma.subcategory.findMany({
      where: { category: { code: categoryCode } },
      select: {
        id: true,
        code: true,
        name: true,
        category: { select: { code: true } },
      },
      orderBy: { code: 'asc' },
    });

    return subcategories.map(({ id, code, name, category }) => ({
      id,
      code,
      name,
      categoryCode: category.code,
    }));
  }
}
