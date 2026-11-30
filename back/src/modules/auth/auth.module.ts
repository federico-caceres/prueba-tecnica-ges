import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PrismaModule } from '../../shared/database/prisma.module';
import { LoginUseCase } from './application/login.use-case';
import { JwtTokenService } from './infrastructure/jwt-token.service';
import { PrismaUserAuthRepository } from './infrastructure/prisma-user-auth.repository';
import { AuthController } from './presentation/auth.controller';
import { JwtAuthGuard } from './presentation/jwt-auth.guard';
import { RolesGuard } from './presentation/roles.guard';

@Module({
  imports: [JwtModule.register({}), PrismaModule],
  controllers: [AuthController],
  providers: [
    LoginUseCase,
    JwtTokenService,
    PrismaUserAuthRepository,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [JwtAuthGuard, RolesGuard, JwtTokenService],
})
export class AuthModule {}
