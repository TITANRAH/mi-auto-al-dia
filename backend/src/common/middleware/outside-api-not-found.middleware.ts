import { NotFoundException } from '@nestjs/common';
import type { NextFunction, Request, RequestHandler, Response } from 'express';
import type { AllExceptionsFilter } from '../filters/all-exceptions.filter.js';

function isApiPath(path: string): boolean {
  return path === '/api' || path.startsWith('/api/');
}

export function createOutsideApiNotFoundHandler(
  filter: AllExceptionsFilter,
): RequestHandler {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (isApiPath(request.path)) {
      next();
      return;
    }
    filter.handleHttp(
      new NotFoundException('Recurso no encontrado'),
      request,
      response,
    );
  };
}
