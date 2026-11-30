import { Injectable } from '@nestjs/common';
import { PrismaService } from './shared/database/prisma.service';

export type HealthCheckStatus = 'healthy' | 'unhealthy';

export interface HealthStatus {
  status: HealthCheckStatus;
  checks: {
    api: HealthCheckStatus;
    database: HealthCheckStatus;
  };
}

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  getHello(): string {
    return 'Hello World!';
  }

  async getHealth(): Promise<HealthStatus> {
    let database: HealthCheckStatus = 'healthy';

    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'unhealthy';
    }

    return {
      status: database === 'healthy' ? 'healthy' : 'unhealthy',
      checks: { api: 'healthy', database },
    };
  }
}
