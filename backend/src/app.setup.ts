import type { INestApplication } from '@nestjs/common';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter.js';
import { HandlerContextInterceptor } from './common/interceptors/handler-context.interceptor.js';
import { createOutsideApiNotFoundHandler } from './common/middleware/outside-api-not-found.middleware.js';
import { createValidationPipe } from './common/pipes/validation.pipe.js';

export function configureApp(app: INestApplication, frontendUrl: string): void {
  app.setGlobalPrefix('api');

  app.enableCors({ origin: [frontendUrl] });

  app.useGlobalPipes(createValidationPipe());

  app.useGlobalInterceptors(new HandlerContextInterceptor());

  const exceptionsFilter = new AllExceptionsFilter();
  app.useGlobalFilters(exceptionsFilter);

  app.use(createOutsideApiNotFoundHandler(exceptionsFilter));
}

export function startupMessage(port: number, environment: string): string {
  return `Servidor listo en el puerto ${port} (entorno ${environment})`;
}
