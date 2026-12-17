import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';
import type { RequestWithContext } from '../types/request-context.js';
import { HandlerContextInterceptor } from './handler-context.interceptor.js';

class HealthController {
  check(): string {
    return 'ok';
  }
}

function createContext(request: Partial<RequestWithContext>) {
  return {
    switchToHttp: () => ({ getRequest: () => request }),
    getClass: () => HealthController,
    getHandler: () => HealthController.prototype.check,
  } as unknown as ExecutionContext;
}

describe('HandlerContextInterceptor', () => {
  const interceptor = new HandlerContextInterceptor();

  it('RF-05: anota en la petición el controlador y el método que la atienden', () => {
    const request: Partial<RequestWithContext> = {};
    const next: CallHandler = { handle: () => of('ok') };

    interceptor.intercept(createContext(request), next);

    expect(request.handlerName).toBe('HealthController.check');
  });

  it('RF-05: deja pasar la respuesta del controlador sin cambiarla', async () => {
    const next: CallHandler = { handle: () => of({ status: 'ok' }) };

    const result = await lastValueFrom(
      interceptor.intercept(createContext({}), next),
    );

    expect(result).toEqual({ status: 'ok' });
  });
});
