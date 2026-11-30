import { PrismaClient } from '@prisma/client';

describe('relaciones de catálogo en PostgreSQL', () => {
  const prisma = new PrismaClient();
  const suffix = `${Date.now()}`;
  const categoryCode = `T${suffix}`;
  const subcategoryCode = `T${suffix}-SUB`;
  const upc = BigInt(`9${suffix.slice(-11)}`);
  let categoryId: string;
  let subcategoryId: string;

  beforeAll(async () => prisma.$connect());

  afterAll(async () => {
    if (subcategoryId) {
      await prisma.product.deleteMany({ where: { subcategoryId } });
      await prisma.subcategory.deleteMany({ where: { id: subcategoryId } });
    }
    if (categoryId) {
      await prisma.category.deleteMany({ where: { id: categoryId } });
    }
    await prisma.$disconnect();
  });

  it('recorre categoría, subcategoría y producto y conserva el instante UTC', async () => {
    const category = await prisma.category.create({
      data: { code: categoryCode, name: categoryCode },
    });
    categoryId = category.id;
    const subcategory = await prisma.subcategory.create({
      data: { categoryId, code: subcategoryCode, name: subcategoryCode },
    });
    subcategoryId = subcategory.id;
    const sourceDate = new Date('2025-11-26T17:03:38.000Z');

    await prisma.product.create({
      data: {
        upc,
        description: 'Producto de integración',
        subcategoryId,
        sourceId: 2,
        dateAdded: sourceDate,
        sourceUpdatedAt: sourceDate,
      },
    });

    const saved = await prisma.category.findUniqueOrThrow({
      where: { id: categoryId },
      include: { subcategories: { include: { products: true } } },
    });

    expect(
      saved.subcategories[0].products[0].upc.toString().padStart(12, '0'),
    ).toBe(upc.toString().padStart(12, '0'));
    expect(saved.subcategories[0].products[0].dateAdded.toISOString()).toBe(
      '2025-11-26T17:03:38.000Z',
    );
  });

  it('rechaza subcategorías con código repetido dentro de una misma categoría', async () => {
    await expect(
      prisma.subcategory.create({
        data: { categoryId, code: subcategoryCode, name: subcategoryCode },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
  });
});
