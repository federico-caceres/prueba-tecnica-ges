import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '@prisma/client';
import { LoginAccount } from './prisma-user-auth.repository';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

@Injectable()
export class JwtTokenService {
  constructor(private readonly jwt: JwtService) {}

  sign(account: LoginAccount, secret: string): Promise<string> {
    return this.jwt.signAsync(
      { email: account.email, role: account.role },
      {
        secret,
        algorithm: 'HS256',
        subject: account.id,
      },
    );
  }

  verify(token: string, secret: string): Promise<AccessTokenClaims> {
    return this.jwt.verifyAsync<AccessTokenClaims>(token, {
      secret,
      algorithms: ['HS256'],
    });
  }
}
