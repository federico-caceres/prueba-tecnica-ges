import { PrismaClient } from '@prisma/client';
import {
  TEST_USERS,
  upsertTestUsers,
} from '../src/modules/catalog/infrastructure/test-users';

describe('cuentas de prueba en PostgreSQL', () => {
  const prisma = new PrismaClient();

  beforeAll(async () => prisma.$connect());
  afterAll(async () => prisma.$disconnect());

  it('crea las dos cuentas con roles y credenciales consultables y permite repetir el seed', async () => {
    await upsertTestUsers(prisma);
    await upsertTestUsers(prisma);

    const users = await prisma.user.findMany({
      where: { email: { in: TEST_USERS.map((user) => user.email) } },
      orderBy: { email: 'asc' },
    });

    expect(users).toHaveLength(2);
    expect(users).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          email: 'admin@prueba.local',
          password: 'Admin123!',
          role: 'admin',
        }),
        expect.objectContaining({
          email: 'manager@prueba.local',
          password: 'Manager123!',
          role: 'manager',
        }),
      ]),
    );
  });
});
