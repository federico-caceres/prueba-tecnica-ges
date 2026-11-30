import { Reflector } from '@nestjs/core';
import { UserRole } from '@prisma/client';
import { AuthenticatedRequest } from '../src/modules/auth/presentation/jwt-auth.guard';
import { RolesGuard } from '../src/modules/auth/presentation/roles.guard';

describe('RolesGuard', () => {
  const handler = () => undefined;
  const controller = class TestController {};
  let reflector: jest.Mocked<Pick<Reflector, 'getAllAndOverride'>>;
  let guard: RolesGuard;

  function contextFor(user?: AuthenticatedRequest['user']) {
    return {
      getHandler: () => handler,
      getClass: () => controller,
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    } as never;
  }

  beforeEach(() => {
    reflector = {
      getAllAndOverride: jest.fn().mockReturnValue([UserRole.admin]),
    };
    guard = new RolesGuard(reflector as unknown as Reflector);
  });

  it('permite al admin una acción protegida para admin', () => {
    expect(
      guard.canActivate(contextFor({ id: 'admin-id', role: UserRole.admin })),
    ).toBe(true);
  });

  it('deniega al manager una acción protegida para admin', () => {
    expect(
      guard.canActivate(
        contextFor({ id: 'manager-id', role: UserRole.manager }),
      ),
    ).toBe(false);
  });

  it('deniega cuando no hay usuario autenticado', () => {
    expect(guard.canActivate(contextFor())).toBe(false);
  });

  it('permite a ambos roles cuando la ruta es de consulta', () => {
    reflector.getAllAndOverride.mockReturnValue([
      UserRole.admin,
      UserRole.manager,
    ]);

    expect(
      guard.canActivate(
        contextFor({ id: 'manager-id', role: UserRole.manager }),
      ),
    ).toBe(true);
  });
});
