import {
  BadRequestException,
  Logger,
  NotFoundException,
  type ArgumentsHost,
} from '@nestjs/common';
import {
  AllExceptionsFilter,
  type ErrorResponse,
} from './all-exceptions.filter.js';
import { Prisma } from '../../generated/prisma/client.js';

function createHost(
  url = '/api/ordenes/99',
  extra: Record<string, unknown> = {},
) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const request = { method: 'GET', originalUrl: url, ...extra };
  const response = { status };
  const host = {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ArgumentsHost;

  return {
    host,
    status,
    body: (): ErrorResponse => json.mock.calls[0][0] as ErrorResponse,
  };
}

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError('Mensaje interno de Prisma', {
    code,
    clientVersion: '7.10.1',
    meta: {
      modelName: 'Commune',
      driverAdapterError:
        'violates foreign key constraint "comuna_id_region_fkey"',
    },
  });
}

function allLogged(spy: { mock: { calls: unknown[][] } }): string {
  return spy.mock.calls.flat().map(String).join('\n');
}

describe('AllExceptionsFilter', () => {
  const filter = new AllExceptionsFilter();

  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    warn = vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});
    error = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('registro (RF-05, RF-06)', () => {
    it('RF-05: un error 4xx se registra con warn y no con error', () => {
      const { host } = createHost();
      filter.catch(new NotFoundException('Orden no encontrada'), host);

      expect(warn).toHaveBeenCalledTimes(1);
      expect(error).not.toHaveBeenCalled();
    });

    it('RF-05: un error 5xx se registra con error e incluye el stack', () => {
      const { host } = createHost();
      const exception = new Error('detalle-secreto-123');
      filter.catch(exception, host);

      expect(error).toHaveBeenCalledTimes(1);
      expect(warn).not.toHaveBeenCalled();
      const logged = allLogged(error);
      expect(logged).toContain('detalle-secreto-123');
      expect(logged).toContain(exception.stack);
    });

    it('RF-05: la línea tiene método, ruta, código, controlador y mensaje', () => {
      const { host } = createHost('/api/ordenes/99', {
        method: 'PATCH',
        handlerName: 'WorkOrdersController.update',
      });
      filter.catch(new NotFoundException('Orden no encontrada'), host);

      expect(allLogged(warn)).toBe(
        'PATCH /api/ordenes/99 404 [WorkOrdersController.update] usuario=- taller=- Orden no encontrada',
      );
    });

    it('RF-05: con usuario autenticado registra su id y el de su taller', () => {
      const { host } = createHost('/api/ordenes/99', {
        user: { userId: 7, workshopId: 3 },
      });
      filter.catch(new NotFoundException('Orden no encontrada'), host);

      expect(allLogged(warn)).toContain('usuario=7 taller=3');
    });

    it('RF-05: un mensaje en forma de lista se registra unido en una línea', () => {
      const { host } = createHost();
      filter.catch(new BadRequestException(['Error uno', 'Error dos']), host);

      expect(allLogged(warn)).toContain('Error uno; Error dos');
    });

    it('RF-06: no registra el cuerpo, los headers ni la query string', () => {
      const { host } = createHost('/api/auth/login?correo=ana@correo.cl', {
        method: 'POST',
        body: { correo: 'ana@correo.cl', contrasena: 'Secreta123' },
        headers: { authorization: 'Bearer token-secreto' },
      });
      filter.catch(new Error('falla'), host);

      const logged = allLogged(error);
      expect(logged).not.toContain('Secreta123');
      expect(logged).not.toContain('ana@correo.cl');
      expect(logged).not.toContain('token-secreto');
    });
  });

  it('RF-01: responde siempre los mismos 5 campos, con timestamp ISO 8601', () => {
    const { host, status, body } = createHost();
    filter.catch(new NotFoundException('Orden no encontrada'), host);

    expect(status).toHaveBeenCalledWith(404);
    expect(Object.keys(body()).sort()).toEqual(
      ['error', 'message', 'path', 'statusCode', 'timestamp'].sort(),
    );
    expect(new Date(body().timestamp).toISOString()).toBe(body().timestamp);
  });

  it('RF-03: un error controlado responde su código y su mensaje', () => {
    const { host, body } = createHost();
    filter.catch(new NotFoundException('Orden no encontrada'), host);

    expect(body()).toMatchObject({
      statusCode: 404,
      message: 'Orden no encontrada',
      error: 'Not Found',
      path: '/api/ordenes/99',
    });
  });

  it('RF-03: una ruta inexistente responde "Recurso no encontrado" en español', () => {
    const { host, body } = createHost('/api/no-existe');
    filter.catch(new NotFoundException('Cannot GET /api/no-existe'), host);

    expect(body().message).toBe('Recurso no encontrado');
  });

  it('RF-01 / RF-02: un JSON mal formado responde 400 con un mensaje en español', () => {
    const parseError = Object.assign(
      new SyntaxError("Expected property name or '}' in JSON at position 1"),
      { type: 'entity.parse.failed', status: 400 },
    );
    const { host, status, body } = createHost('/api/ordenes');
    filter.catch(
      new BadRequestException(parseError.message, { cause: parseError }),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(body().message).toBe(
      'El cuerpo de la petición no es un JSON válido',
    );
  });

  it('RF-01: una lista de mensajes (validación) se conserva como lista', () => {
    const { host, status, body } = createHost();
    filter.catch(
      new BadRequestException(['El nombre es obligatorio', 'Otro error']),
      host,
    );

    expect(status).toHaveBeenCalledWith(400);
    expect(body()).toMatchObject({
      message: ['El nombre es obligatorio', 'Otro error'],
      error: 'Bad Request',
    });
  });

  it('RF-04: un error inesperado responde 500 genérico sin detalles internos', () => {
    const { host, status, body } = createHost();
    filter.catch(new Error('detalle-secreto-123'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(body()).toMatchObject({
      statusCode: 500,
      message: 'Error interno del servidor',
      error: 'Internal Server Error',
    });
    const text = JSON.stringify(body());
    expect(text).not.toContain('detalle-secreto-123');
    expect(text).not.toContain('all-exceptions.filter');
  });

  it('RF-04: algo lanzado que no es un Error también responde 500 genérico', () => {
    const { host, status, body } = createHost();
    filter.catch('texto suelto', host);

    expect(status).toHaveBeenCalledWith(500);
    expect(body().message).toBe('Error interno del servidor');
  });

  it('RF-04: si el propio filtro falla, igual responde 500 genérico y lo registra con error', () => {
    const { host, status, body } = createHost('/api/x', {
      originalUrl: undefined,
    });
    filter.catch(new NotFoundException('Orden no encontrada'), host);

    expect(status).toHaveBeenCalledWith(500);
    expect(body()).toMatchObject({
      statusCode: 500,
      message: 'Error interno del servidor',
      error: 'Internal Server Error',
    });
    expect(Object.keys(body()).sort()).toEqual(
      ['error', 'message', 'path', 'statusCode', 'timestamp'].sort(),
    );
    expect(error).toHaveBeenCalledTimes(1);
  });

  it('RF-06: la ruta del error no incluye la query string', () => {
    const { host, body } = createHost('/api/clientes?correo=ana@correo.cl');
    filter.catch(new NotFoundException('Cliente no encontrado'), host);

    expect(body().path).toBe('/api/clientes');
  });
  describe('errores de la base de datos (spec 002, RF-10)', () => {
    it.each([
      ['P2002', 409, 'Conflict', 'Ya existe un registro con esos datos'],
      ['P2025', 404, 'Not Found', 'El registro solicitado no existe'],
      [
        'P2003',
        409,
        'Conflict',
        'La operación no es válida porque hace referencia a datos relacionados',
      ],
    ])(
      'RF-10: %s responde %i con un mensaje en español',
      (code, statusCode, errorName, message) => {
        const { host, status, body } = createHost('/api/clientes');
        filter.catch(prismaError(code), host);

        expect(status).toHaveBeenCalledWith(statusCode);
        expect(body()).toMatchObject({
          statusCode,
          message,
          error: errorName,
          path: '/api/clientes',
        });
      },
    );

    it('RF-10: no expone meta de Prisma y registra con warn', () => {
      const { host, body } = createHost('/api/clientes');
      filter.catch(prismaError('P2002'), host);

      const text = JSON.stringify(body()) + allLogged(warn);
      expect(text).not.toContain('Commune');
      expect(text).not.toContain('comuna_id_region_fkey');
      expect(text).not.toContain('Mensaje interno de Prisma');
      expect(warn).toHaveBeenCalledTimes(1);
      expect(error).not.toHaveBeenCalled();
    });

    it('RF-10: otro error de Prisma (p. ej. una regla CHECK, P2039) sigue siendo 500 genérico', () => {
      const { host, status, body } = createHost('/api/vehiculos/7');
      filter.catch(prismaError('P2039'), host);

      expect(status).toHaveBeenCalledWith(500);
      expect(body().message).toBe('Error interno del servidor');
      expect(error).toHaveBeenCalledTimes(1);
    });
  });
});
