import { Prisma, PrismaClient } from '@prisma/client';
import {
  CatalogImportPort,
  CatalogImportSummary,
  ImportEntityCounts,
  ProductImportRecord,
} from '../application/catalog-import.port';
import { TEST_USERS, upsertTestUsers } from './test-users';

type TransactionClient = Prisma.TransactionClient;

export class PrismaCatalogRepository implements CatalogImportPort {
  constructor(private readonly prisma: PrismaClient) {}

  import(records: ProductImportRecord[]): Promise<CatalogImportSummary> {
    return this.prisma.$transaction(
      async (tx) => this.importInTransaction(tx, records),
      { maxWait: 10_000, timeout: 30_000 },
    );
  }

  private async importInTransaction(
    tx: TransactionClient,
    records: ProductImportRecord[],
  ): Promise<CatalogImportSummary> {
    const categoryCodes = [...new Set(records.map((row) => row.CategoryCode))];
    const categoryCounts = this.emptyCounts(categoryCodes.length);
    const categoryIds = new Map<string, string>();

    for (const code of categoryCodes) {
      const existing = await tx.category.findUnique({ where: { code } });
      const saved =
        existing && existing.name === code
          ? existing
          : await tx.category.upsert({
              where: { code },
              create: { code, name: code },
              update: { name: code },
            });
      categoryIds.set(code, saved.id);
      this.countChange(
        categoryCounts,
        existing === null,
        existing?.name === code,
      );
    }

    const subcategoryKeys = new Map<
      string,
      { categoryCode: string; code: string }
    >();
    for (const row of records) {
      const key = `${row.CategoryCode}\u0000${row.SubCategoryCode}`;
      subcategoryKeys.set(key, {
        categoryCode: row.CategoryCode,
        code: row.SubCategoryCode,
      });
    }
    const subcategoryCounts = this.emptyCounts(subcategoryKeys.size);
    const subcategoryIds = new Map<string, string>();

    for (const [key, item] of subcategoryKeys) {
      const categoryId = categoryIds.get(item.categoryCode);
      if (!categoryId)
        throw new Error(`No existe categoría para ${item.categoryCode}.`);
      const where = {
        categoryId_code: { categoryId, code: item.code },
      };
      const existing = await tx.subcategory.findUnique({ where });
      const saved =
        existing && existing.name === item.code
          ? existing
          : await tx.subcategory.upsert({
              where,
              create: { categoryId, code: item.code, name: item.code },
              update: { name: item.code },
            });
      subcategoryIds.set(key, saved.id);
      this.countChange(
        subcategoryCounts,
        existing === null,
        existing?.name === item.code,
      );
    }

    const productCounts = this.emptyCounts(records.length);
    for (const row of records) {
      const upc = BigInt(row.UpcCode);
      const subcategoryKey = `${row.CategoryCode}\u0000${row.SubCategoryCode}`;
      const subcategoryId = subcategoryIds.get(subcategoryKey);
      if (!subcategoryId) {
        throw new Error(
          `No existe la subcategoría ${row.SubCategoryCode} de ${row.CategoryCode}.`,
        );
      }

      const data = {
        description: row.UpcDescription,
        subcategoryId,
        sourceId: Number.parseInt(row.Id, 10),
        dateAdded: new Date(row.DateAdded),
        sourceUpdatedAt: new Date(row.UpdatedDate),
        addedBy: row.AddedBy || null,
        modifiedBy: row.ModifiedBy || null,
        upcProvisional: row.upcProvisional,
      };
      const existing = await tx.product.findUnique({ where: { upc } });
      const unchanged =
        existing !== null &&
        existing.description === data.description &&
        existing.subcategoryId === data.subcategoryId &&
        existing.sourceId === data.sourceId &&
        existing.dateAdded.getTime() === data.dateAdded.getTime() &&
        existing.sourceUpdatedAt.getTime() === data.sourceUpdatedAt.getTime() &&
        existing.addedBy === data.addedBy &&
        existing.modifiedBy === data.modifiedBy;
      const fullyUnchanged =
        unchanged && existing.upcProvisional === data.upcProvisional;
      if (existing === null) {
        await tx.product.upsert({
          where: { upc },
          create: { upc, ...data },
          update: data,
        });
      } else if (!fullyUnchanged) {
        await tx.product.upsert({
          where: { upc },
          create: { upc, ...data },
          update: data,
        });
      }
      this.countChange(productCounts, existing === null, fullyUnchanged);
    }

    const userCounts = this.emptyCounts(TEST_USERS.length);
    for (const testUser of TEST_USERS) {
      const existing = await tx.user.findUnique({
        where: { email: testUser.email },
      });
      this.countChange(
        userCounts,
        existing === null,
        existing?.password === testUser.password &&
          existing.role === testUser.role,
      );
    }
    await upsertTestUsers(tx);

    return {
      processedRows: records.length,
      provisionalUpcs: records.filter((record) => record.upcProvisional).length,
      categories: categoryCounts,
      subcategories: subcategoryCounts,
      products: productCounts,
      users: userCounts,
    };
  }

  private emptyCounts(total: number): ImportEntityCounts {
    return { total, created: 0, updated: 0, unchanged: 0 };
  }

  private countChange(
    counts: ImportEntityCounts,
    created: boolean,
    unchanged: boolean,
  ): void {
    if (created) counts.created += 1;
    else if (unchanged) counts.unchanged += 1;
    else counts.updated += 1;
  }
}
