import type { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type {
  AccountAccess,
  AuthRepository,
} from '../../auth/auth.repository.js';
import { UserRole, UserStatus } from '../../generated/prisma/client.js';
import type { RequestWithContext } from '../types/request-context.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

const jwt = new JwtService({ secret: 'secreto-ficticio-solo-para-pruebas' });
const otherJwt = new JwtService({ secret: 'otro-secreto-ficticio' });

const workshopAccount: AccountAccess = {
  id: 1,
  role: UserRole.TALLER,
  status: UserStatus.ACTIVO,
  workshopId: 10,
};

function createGuard(account: AccountAccess | null) {
  const findAccess = vi.fn().mockResolvedValue(account);
  const repository = { findAccess } as unknown as AuthRepository;
  return { findAccess, guard: new JwtAuthGuard(jwt, repository) };
}

function createRequest(authorization?: string) {
  const request = { headers: { authorization } } as RequestWithContext;
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { request, context };
}

describe('JwtAuthGuard', () => {
  it('RF-04: con un token válido deja pasar y guarda quién hizo la petición', async () => {
    const { findAccess, guard } = createGuard(workshopAccount);
    const { request, context } = createRequest(
      `Bearer ${jwt.sign({ sub: 1 }, { expiresIn: '8h' })}`,
    );

    await expect(guard.canActivate(context)).resolves.toBe(true);

    expect(findAccess).toHaveBeenCalledWith(1);
    expect(request.user).toEqual({
      userId: 1,
      role: UserRole.TALLER,
      workshopId: 10,
    });
  });

  it('RF-04: un cliente no tiene taller en sus datos', async () => {
    const { guard } = createGuard({
      id: 3,
      role: UserRole.CLIENTE,
      status: UserStatus.ACTIVO,
      workshopId: null,
    });
    const { request, context } = createRequest(
      `Bearer ${jwt.sign({ sub: 3 }, { expiresIn: '8h' })}`,
    );

    await guard.canActivate(context);

    expect(request.user).toEqual({ userId: 3, role: UserRole.CLIENTE });
  });

  it.each<[string, string | undefined]>([
    ['no viene la cabecera', undefined],
    ['la cabecera no es Bearer', `Basic ${jwt.sign({ sub: 1 })}`],
    ['el token no es un JWT', 'Bearer cualquier-cosa'],
    ['el token venció', `Bearer ${jwt.sign({ sub: 1 }, { expiresIn: -1 })}`],
    ['el token se firmó con otra clave', `Bearer ${otherJwt.sign({ sub: 1 })}`],
  ])(
    'RF-04: responde 401 sin consultar la base si %s',
    async (_reason, authorization) => {
      const { findAccess, guard } = createGuard(workshopAccount);
      const { context } = createRequest(authorization);

      await expect(guard.canActivate(context)).rejects.toMatchObject({
        status: 401,
      });
      expect(findAccess).not.toHaveBeenCalled();
    },
  );

  it.each<[string, AccountAccess | null]>([
    ['ya no existe', null],
    ['está inactiva', { ...workshopAccount, status: UserStatus.INACTIVO }],
  ])(
    'RF-04: responde 401 si el token es válido pero la cuenta %s',
    async (_reason, account) => {
      const { guard } = createGuard(account);
      const { request, context } = createRequest(
        `Bearer ${jwt.sign({ sub: 1 }, { expiresIn: '8h' })}`,
      );

      await expect(guard.canActivate(context)).rejects.toMatchObject({
        status: 401,
      });
      expect(request.user).toBeUndefined();
    },
  );

  it('RF-04: si falla la base de datos no lo confunde con una sesión inválida', async () => {
    const { findAccess, guard } = createGuard(null);
    const databaseError = new Error('base de datos caída');
    findAccess.mockRejectedValue(databaseError);
    const { context } = createRequest(
      `Bearer ${jwt.sign({ sub: 1 }, { expiresIn: '8h' })}`,
    );

    await expect(guard.canActivate(context)).rejects.toBe(databaseError);
  });
});
