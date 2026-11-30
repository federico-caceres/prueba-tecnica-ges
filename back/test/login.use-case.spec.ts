import { UnauthorizedException } from '@nestjs/common';
import { LoginUseCase } from '../src/modules/auth/application/login.use-case';
import { JwtTokenService } from '../src/modules/auth/infrastructure/jwt-token.service';
import { PrismaUserAuthRepository } from '../src/modules/auth/infrastructure/prisma-user-auth.repository';

jest.mock('../src/modules/auth/infrastructure/jwt-token.service', () => ({
  JwtTokenService: class JwtTokenService {},
}));

describe('LoginUseCase', () => {
  const account = {
    id: 'user-id',
    email: 'admin@prueba.local',
    password: 'Admin123!',
    role: 'admin' as const,
  };
  let useCase: LoginUseCase;
  let users: jest.Mocked<Pick<PrismaUserAuthRepository, 'findByEmail'>>;
  let tokens: jest.Mocked<Pick<JwtTokenService, 'sign'>>;

  beforeEach(() => {
    users = { findByEmail: jest.fn().mockResolvedValue(account) };
    tokens = { sign: jest.fn().mockResolvedValue('signed-token') };
    useCase = new LoginUseCase(
      users as unknown as PrismaUserAuthRepository,
      tokens as unknown as JwtTokenService,
    );
  });

  it('emite un token para credenciales válidas', async () => {
    await expect(
      useCase.execute('admin@prueba.local', 'Admin123!', 'test-secret'),
    ).resolves.toEqual({ accessToken: 'signed-token' });
    expect(tokens.sign).toHaveBeenCalledWith(account, 'test-secret');
  });

  it('rechaza un usuario inexistente', async () => {
    users.findByEmail.mockResolvedValue(null);

    await expect(
      useCase.execute('missing@prueba.local', 'Admin123!', 'test-secret'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tokens.sign).not.toHaveBeenCalled();
  });

  it('rechaza una contraseña incorrecta', async () => {
    await expect(
      useCase.execute('admin@prueba.local', 'wrong', 'test-secret'),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(tokens.sign).not.toHaveBeenCalled();
  });

  it('rechaza un secreto ausente', async () => {
    await expect(
      useCase.execute('admin@prueba.local', 'Admin123!', undefined),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(users.findByEmail).not.toHaveBeenCalled();
  });
});
