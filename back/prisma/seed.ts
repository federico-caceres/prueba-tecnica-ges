import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import {
  TEST_USERS,
  upsertTestUsers,
} from '../src/modules/catalog/infrastructure/test-users';

const prisma = new PrismaClient();

async function main(): Promise<void> {
  await upsertTestUsers(prisma);

  process.stdout.write(
    `Cuentas de prueba disponibles: ${TEST_USERS.map((user) => user.email).join(', ')}\n`,
  );
}

main()
  .catch((error: unknown) => {
    process.stderr.write(
      `${error instanceof Error ? error.message : String(error)}\n`,
    );
    process.exitCode = 1;
  })
  .finally(async () => prisma.$disconnect());
