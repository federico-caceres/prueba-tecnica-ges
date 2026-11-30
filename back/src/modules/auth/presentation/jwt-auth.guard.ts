import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import type { Request } from 'express';
import { AccessTokenClaims, JwtTokenService } from '../infrastructure/jwt-token.service';

export interface AuthenticatedPrincipal {
  id: string;
  email: string;
  role: UserRole;
}

export type AuthenticatedRequest = Request & {
  user?: AuthenticatedPrincipal;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly tokens: JwtTokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const secret = request.header('x-jwt-secret');
    const token = this.extractToken(request);

    if (!secret?.trim() || !token) {
      throw new UnauthorizedException('Falta el token o X-Jwt-Secret.');
    }

    let claims: AccessTokenClaims;
    try {
      claims = await this.tokens.verify(token, secret);
    } catch {
      throw new UnauthorizedException('El token o su firma no son válidos.');
    }

    if (
      !claims.sub ||
      !claims.email ||
      !Object.values(UserRole).includes(claims.role)
    ) {
      throw new UnauthorizedException('El token no contiene una identidad válida.');
    }

    request.user = {
      id: claims.sub,
      email: claims.email,
      role: claims.role,
    };
    return true;
  }

  private extractToken(request: AuthenticatedRequest): string | undefined {
    const isLegacyDelete =
      request.method === 'GET' && /\/products\/[^/]+\/delete\/?$/.test(request.path);
    const isRead = request.method === 'GET' && !isLegacyDelete;

    if (!isRead) {
      const bodyToken = request.body?.token;
      return typeof bodyToken === 'string' ? bodyToken : undefined;
    }

    const authorization = request.header('authorization');
    const match = authorization?.match(/^Bearer\s+(.+)$/i);
    return match?.[1];
  }
}
