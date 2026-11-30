import { PrismaClient } from '@prisma/client';
import { ImportCatalogUseCase } from '../src/modules/catalog/application/import-catalog.use-case';
import { PrismaCatalogRepository } from '../src/modules/catalog/infrastructure/prisma-catalog.repository';
import { ProductImportRecord } from '../src/modules/catalog/application/catalog-import.port';

describe('importación idempotente del catálogo en PostgreSQL', () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}`.slice(-8);
  const categoryCode = `I${suffix}`;
  const subcategoryCode = `I${suffix}-SUB`;
  const upc = `9${suffix.padStart(11, '0')}`;

  const row = (
    description = 'Producto de integración',
  ): ProductImportRecord => ({
    Id: '50',
    UpcDescription: description,
    UpcCode: upc,
    CategoryCode: categoryCode,
    SubCategoryCode: subcategoryCode,
    DateAdded: '2025-11-26T17:03:38Z',
    UpdatedDate: '2025-11-30T17:03:38Z',
    AddedBy: 'usuario1',
    ModifiedBy: 'usuario2',
    upcProvisional: false,
  });

  beforeAll(async () => prisma.$connect());

  afterAll(async () => {
    await prisma.product.deleteMany({ where: { upc: BigInt(upc) } });
    await prisma.subcategory.deleteMany({ where: { code: subcategoryCode } });
    await prisma.category.deleteMany({ where: { code: categoryCode } });
    await prisma.$disconnect();
  });

  it('no duplica registros y actualiza por UPC cuando cambian los datos de origen', async () => {
    const useCase = new ImportCatalogUseCase(
      new PrismaCatalogRepository(prisma),
    );

    const first = await useCase.execute([row()]);
    expect(first.categories.created).toBe(1);
    expect(first.subcategories.created).toBe(1);
    expect(first.products.created).toBe(1);
    const initiallySaved = await prisma.product.findUniqueOrThrow({
      where: { upc: BigInt(upc) },
    });

    const second = await useCase.execute([row()]);
    expect(second.categories.unchanged).toBe(1);
    expect(second.subcategories.unchanged).toBe(1);
    expect(second.products.unchanged).toBe(1);
    const unchangedSaved = await prisma.product.findUniqueOrThrow({
      where: { upc: BigInt(upc) },
    });
    expect(unchangedSaved.updatedAt.getTime()).toBe(
      initiallySaved.updatedAt.getTime(),
    );

    const updated = await useCase.execute([row('Descripción actualizada')]);
    expect(updated.products.updated).toBe(1);
    const saved = await prisma.product.findUniqueOrThrow({
      where: { upc: BigInt(upc) },
    });
    expect(saved.description).toBe('Descripción actualizada');
    expect(await prisma.product.count({ where: { upc: BigInt(upc) } })).toBe(1);
  });

  it('revierte categorías y subcategorías si falla una escritura posterior', async () => {
    const rollbackCode = `R${suffix}`;
    const rollbackRow = {
      ...row(),
      UpcCode: `8${suffix.padStart(11, '0')}`,
      CategoryCode: rollbackCode,
      SubCategoryCode: `${rollbackCode}-SUB`,
      DateAdded: 'fecha inválida',
    };
    const useCase = new ImportCatalogUseCase(
      new PrismaCatalogRepository(prisma),
    );

    await expect(useCase.execute([rollbackRow])).rejects.toBeDefined();
    expect(
      await prisma.category.findUnique({ where: { code: rollbackCode } }),
    ).toBeNull();
  });
});
