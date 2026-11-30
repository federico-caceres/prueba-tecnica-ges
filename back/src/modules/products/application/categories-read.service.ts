import { Injectable } from '@nestjs/common';
import {
  CategoryReadView,
  PrismaCatalogReadRepository,
  SubcategoryReadView,
} from '../infrastructure/prisma-catalog-read.repository';

@Injectable()
export class CategoriesReadService {
  constructor(private readonly catalog: PrismaCatalogReadRepository) {}

  list(): Promise<CategoryReadView[]> {
    return this.catalog.findCategories();
  }

  listSubcategories(categoryCode: string): Promise<SubcategoryReadView[]> {
    return this.catalog.findSubcategoriesByCategoryCode(categoryCode);
  }
}
