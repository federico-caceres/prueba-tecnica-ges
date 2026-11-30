import { PrismaClient } from '@prisma/client';

export const TEST_USERS = [
  {
    email: 'admin@prueba.local',
    password: 'Admin123!',
    role: 'admin' as const,
  },
  {
    email: 'manager@prueba.local',
    password: 'Manager123!',
    role: 'manager' as const,
  },
];

export type UserUpsertStore = { user: PrismaClient['user'] };

export async function upsertTestUsers(store: UserUpsertStore): Promise<void> {
  for (const user of TEST_USERS) {
    const existing = await store.user.findUnique({
      where: { email: user.email },
    });
    if (
      !existing ||
      existing.password !== user.password ||
      existing.role !== user.role
    ) {
      await store.user.upsert({
        where: { email: user.email },
        create: user,
        update: { password: user.password, role: user.role },
      });
    }
  }
}
