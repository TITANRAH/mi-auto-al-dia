import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { UserRole } from '../../generated/prisma/client.js';
import { Roles } from '../decorators/roles.decorator.js';
import { RolesGuard } from './roles.guard.js';

@Roles(UserRole.TALLER)
class WorkshopController {
  list = () => undefined;

  @Roles(UserRole.TALLER, UserRole.CLIENTE)
  shared() {
    return undefined;
  }
}

class OpenController {
  list = () => undefined;
}

function createContext(
  controller: new () => object,
  handler: () => void,
  role?: UserRole,
) {
  const request = { user: role && { userId: 1, role } };
  return {
    getClass: () => controller,
    getHandler: () => handler,
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
}

const workshop = new WorkshopController();
const open = new OpenController();

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());

  it.each<[string, ExecutionContext]>([
    [
      'el perfil es el que pide el controlador',
      createContext(WorkshopController, workshop.list, UserRole.TALLER),
    ],
    [
      'el método permite más perfiles que el controlador',
      createContext(
        WorkshopController,
        Object.getOwnPropertyDescriptor(WorkshopController.prototype, 'shared')!
          .value as () => void,
        UserRole.CLIENTE,
      ),
    ],
    [
      'la ruta no pide un perfil',
      createContext(OpenController, open.list, UserRole.CLIENTE),
    ],
  ])('RF-04: deja pasar si %s', (_reason, context) => {
    expect(guard.canActivate(context)).toBe(true);
  });

  it.each<[string, UserRole | undefined]>([
    ['el perfil es otro', UserRole.CLIENTE],
    ['no se sabe quién hizo la petición', undefined],
  ])('RF-04: responde 403 si %s', (_reason, role) => {
    const context = createContext(WorkshopController, workshop.list, role);

    expect(() => guard.canActivate(context)).toThrow(
      expect.objectContaining({ status: 403 }),
    );
  });
});
