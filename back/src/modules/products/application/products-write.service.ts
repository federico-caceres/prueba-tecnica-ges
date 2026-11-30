import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  PrismaProductWriteRepository,
  ProductWriteData,
} from '../infrastructure/prisma-product-write.repository';

export interface ProductWriteInput {
  upcCode: string;
  upcDescription: string;
  categoryCode: string;
  subCategoryCode: string;
  dateAdded: string;
  updatedDate: string;
  addedBy?: string | null;
  modifiedBy?: string | null;
}

@Injectable()
export class ProductsWriteService {
  constructor(private readonly products: PrismaProductWriteRepository) {}

  async create(input: ProductWriteInput) {
    const data = await this.toWriteData(input);
    if (await this.products.findByUpc(data.upc)) {
      throw new ConflictException('El UPC ya existe en el catálogo.');
    }

    try {
      return await this.products.create({ ...data, upcProvisional: false });
    } catch (error) {
      this.throwIfDuplicateUpc(error);
      throw error;
    }
  }

  async update(id: string, input: ProductWriteInput) {
    const current = await this.products.findById(id);
    if (!current) throw new NotFoundException('No existe el producto solicitado.');

    const data = await this.toWriteData(input);
    const sameUpc = current.upc === data.upc;
    if (!sameUpc && (await this.products.findByUpc(data.upc))) {
      throw new ConflictException('El UPC ya existe en el catálogo.');
    }

    try {
      return await this.products.update(id, {
        ...data,
        upcProvisional: sameUpc ? current.upcProvisional : false,
      });
    } catch (error) {
      this.throwIfDuplicateUpc(error);
      throw error;
    }
  }

  async delete(id: string): Promise<{ message: string }> {
    const current = await this.products.findById(id);
    if (!current) throw new NotFoundException('No existe el producto solicitado.');

    await this.products.delete(id);
    return { message: 'Producto eliminado.' };
  }

  private async toWriteData(input: ProductWriteInput): Promise<ProductWriteData> {
    const subcategory = await this.products.findSubcategoryId(
      input.categoryCode,
      input.subCategoryCode,
    );
    if (!subcategory) {
      throw new BadRequestException(
        'La subcategoría indicada no pertenece a la categoría seleccionada.',
      );
    }

    return {
      upc: BigInt(input.upcCode),
      description: input.upcDescription,
      subcategoryId: subcategory.id,
      dateAdded: new Date(input.dateAdded),
      sourceUpdatedAt: new Date(input.updatedDate),
      addedBy: input.addedBy ?? null,
      modifiedBy: input.modifiedBy ?? null,
      upcProvisional: false,
    };
  }

  private throwIfDuplicateUpc(error: unknown): void {
    if (this.products.isUniqueConstraintError(error)) {
      throw new ConflictException('El UPC ya existe en el catálogo.');
    }
  }
}
