import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtTokenService } from '../infrastructure/jwt-token.service';
import { PrismaUserAuthRepository } from '../infrastructure/prisma-user-auth.repository';

@Injectable()
export class LoginUseCase {
  constructor(
    private readonly users: PrismaUserAuthRepository,
    private readonly tokens: JwtTokenService,
  ) {}

  async execute(
    username: string,
    password: string,
    jwtSecret: string | undefined,
  ): Promise<{ accessToken: string }> {
    if (!jwtSecret?.trim()) {
      throw new UnauthorizedException('Falta el encabezado X-Jwt-Secret.');
    }

    const user = await this.users.findByEmail(username);
    if (!user) {
      throw new UnauthorizedException('El usuario no existe.');
    }
    if (user.password !== password) {
      throw new UnauthorizedException('La contraseña es incorrecta.');
    }

    return {
      accessToken: await this.tokens.sign(user, jwtSecret),
    };
  }
}
