import {
  Catch,
  HttpException,
  HttpStatus,
  Logger,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common';
import { STATUS_CODES } from 'node:http';
import type { Response } from 'express';
import type { RequestWithContext } from '../types/request-context.js';
import { Prisma } from '../../generated/prisma/client.js';

export interface ErrorResponse {
  statusCode: number;
  message: string | string[];
  error: string;
  path: string;
  timestamp: string;
}

interface MappedError {
  statusCode: number;
  message: string | string[];
}

const GENERIC_SERVER_ERROR = 'Error interno del servidor';
const ROUTE_NOT_FOUND = 'Recurso no encontrado';
const INVALID_JSON_BODY = 'El cuerpo de la petición no es un JSON válido';

const JSON_PARSE_FAILED = 'entity.parse.failed';

const PRISMA_ERRORS: Record<string, MappedError> = {
  P2002: {
    statusCode: HttpStatus.CONFLICT,
    message: 'Ya existe un registro con esos datos',
  },
  P2025: {
    statusCode: HttpStatus.NOT_FOUND,
    message: 'El registro solicitado no existe',
  },
  P2003: {
    statusCode: HttpStatus.CONFLICT,
    message:
      'La operación no es válida porque hace referencia a datos relacionados',
  },
};

const NEST_ROUTE_NOT_FOUND = /^Cannot [A-Z]+ \//;

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    this.handleHttp(
      exception,
      http.getRequest<RequestWithContext>(),
      http.getResponse<Response>(),
    );
  }

  handleHttp(
    exception: unknown,
    request: RequestWithContext,
    response: Response,
  ): void {
    try {
      this.respond(exception, request, response);
    } catch (failure) {
      this.respondFallback(failure, response);
    }
  }

  private respondFallback(failure: unknown, response: Response): void {
    const stack = failure instanceof Error ? failure.stack : String(failure);
    this.logger.error(
      'Falla en el filtro de excepciones al procesar un error',
      stack,
    );

    const body: ErrorResponse = {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: GENERIC_SERVER_ERROR,
      error: 'Internal Server Error',
      path: '-',
      timestamp: new Date().toISOString(),
    };
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json(body);
  }

  private respond(
    exception: unknown,
    request: RequestWithContext,
    response: Response,
  ): void {
    const { statusCode, message } =
      this.mapKnownError(exception) ?? this.mapHttpOrUnknown(exception);
    const path = request.originalUrl.split('?')[0];

    this.log(exception, request, path, statusCode, message);

    const body: ErrorResponse = {
      statusCode,
      message,
      error: STATUS_CODES[statusCode] ?? 'Error',
      path,
      timestamp: new Date().toISOString(),
    };

    response.status(statusCode).json(body);
  }

  private log(
    exception: unknown,
    request: RequestWithContext,
    path: string,
    statusCode: number,
    message: string | string[],
  ): void {
    const handler = request.handlerName ?? '-';
    const userId = request.user?.userId ?? '-';
    const workshopId = request.user?.workshopId ?? '-';
    const prefix = `${request.method} ${path} ${statusCode} [${handler}] usuario=${userId} taller=${workshopId}`;

    if (statusCode >= 500) {
      const realMessage =
        exception instanceof Error ? exception.message : String(exception);
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(`${prefix} ${realMessage}`, stack);
      return;
    }

    const text = Array.isArray(message) ? message.join('; ') : message;
    this.logger.warn(`${prefix} ${text}`);
  }

  private mapKnownError(exception: unknown): MappedError | null {
    if (
      exception instanceof HttpException &&
      isJsonParseError(exception.cause)
    ) {
      return { statusCode: HttpStatus.BAD_REQUEST, message: INVALID_JSON_BODY };
    }
    if (
      exception instanceof Prisma.PrismaClientKnownRequestError &&
      exception.code in PRISMA_ERRORS
    ) {
      return PRISMA_ERRORS[exception.code];
    }
    return null;
  }

  private mapHttpOrUnknown(exception: unknown): MappedError {
    if (!(exception instanceof HttpException)) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        message: GENERIC_SERVER_ERROR,
      };
    }

    const statusCode = exception.getStatus();
    const message = this.extractMessage(exception);

    if (typeof message === 'string' && NEST_ROUTE_NOT_FOUND.test(message)) {
      return { statusCode, message: ROUTE_NOT_FOUND };
    }
    return { statusCode, message };
  }

  private extractMessage(exception: HttpException): string | string[] {
    const response = exception.getResponse();
    if (typeof response === 'string') {
      return response;
    }
    if (
      typeof response === 'object' &&
      'message' in response &&
      (typeof response.message === 'string' || Array.isArray(response.message))
    ) {
      return response.message as string | string[];
    }
    return exception.message;
  }
}

function isJsonParseError(cause: unknown): boolean {
  return (
    cause instanceof SyntaxError &&
    'type' in cause &&
    cause.type === JSON_PARSE_FAILED
  );
}
