import { NotFoundException } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';
import { AllExceptionsFilter } from '../filters/all-exceptions.filter.js';
import { createOutsideApiNotFoundHandler } from './outside-api-not-found.middleware.js';

function run(path: string) {
  const filter = new AllExceptionsFilter();
  const handleHttp = vi
    .spyOn(filter, 'handleHttp')
    .mockImplementation(() => {});
  const next = vi.fn() as NextFunction;
  const request = { method: 'GET', path, originalUrl: path } as Request;
  const response = {} as Response;

  createOutsideApiNotFoundHandler(filter)(request, response, next);

  return { handleHttp, next, request, response };
}

describe('createOutsideApiNotFoundHandler', () => {
  it.each(['/api', '/api/health', '/api/no-existe'])(
    'RF-09: deja pasar %s hacia NestJS',
    (path) => {
      const { handleHttp, next } = run(path);

      expect(next).toHaveBeenCalledTimes(1);
      expect(handleHttp).not.toHaveBeenCalled();
    },
  );

  it.each(['/health', '/', '/apix'])(
    'RF-09 / RF-11: responde %s con un 404 a través del filtro',
    (path) => {
      const { handleHttp, next, request, response } = run(path);

      expect(next).not.toHaveBeenCalled();
      expect(handleHttp).toHaveBeenCalledTimes(1);
      const [exception, receivedRequest, receivedResponse] =
        handleHttp.mock.calls[0];
      expect(exception).toBeInstanceOf(NotFoundException);
      expect((exception as NotFoundException).message).toBe(
        'Recurso no encontrado',
      );
      expect(receivedRequest).toBe(request);
      expect(receivedResponse).toBe(response);
    },
  );
});
