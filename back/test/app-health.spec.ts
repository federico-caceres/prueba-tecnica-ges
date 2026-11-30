import { PrismaService } from '../src/shared/database/prisma.service';
import { AppService } from '../src/app.service';
import { AppController } from '../src/app.controller';

describe('AppService health', () => {
  let queryRaw: jest.Mock;
  let service: AppService;

  beforeEach(() => {
    queryRaw = jest.fn().mockResolvedValue([{ '?column?': 1 }]);
    const prisma = { $queryRaw: queryRaw } as unknown as PrismaService;
    service = new AppService(prisma);
  });

  it('reports API and database healthy when the connectivity query succeeds', async () => {
    await expect(service.getHealth()).resolves.toEqual({
      status: 'healthy',
      checks: { api: 'healthy', database: 'healthy' },
    });
    expect(queryRaw).toHaveBeenCalledTimes(1);
  });

  it('reports the database unhealthy without exposing the connection error', async () => {
    queryRaw.mockRejectedValue(new Error('private database connection detail'));

    await expect(service.getHealth()).resolves.toEqual({
      status: 'unhealthy',
      checks: { api: 'healthy', database: 'unhealthy' },
    });
    await expect(service.getHealth()).resolves.not.toHaveProperty(
      'checks.database.error',
    );
  });

  it('sets HTTP 503 when the database is unhealthy', async () => {
    queryRaw.mockRejectedValue(new Error('private database connection detail'));
    const response = { status: jest.fn() };
    const controller = new AppController(service);

    await expect(controller.getHealth(response as never)).resolves.toEqual({
      status: 'unhealthy',
      checks: { api: 'healthy', database: 'unhealthy' },
    });
    expect(response.status).toHaveBeenCalledWith(503);
  });

  it('keeps HTTP 200 when the database is healthy', async () => {
    const response = { status: jest.fn() };
    const controller = new AppController(service);

    await expect(controller.getHealth(response as never)).resolves.toEqual({
      status: 'healthy',
      checks: { api: 'healthy', database: 'healthy' },
    });
    expect(response.status).not.toHaveBeenCalled();
  });
});
