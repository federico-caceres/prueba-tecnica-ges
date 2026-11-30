import { Injectable } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../../../shared/database/prisma.service';

export interface LoginAccount {
  id: string;
  email: string;
  password: string;
  role: UserRole;
}

@Injectable()
export class PrismaUserAuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByEmail(email: string): Promise<LoginAccount | null> {
    return this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, password: true, role: true },
    });
  }
}
