import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { configureApp, startupMessage } from './app.setup.js';
import type { EnvironmentVariables } from './config/env.validation.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  const config = app.get(ConfigService<EnvironmentVariables, true>);
  const port = config.get('PORT', { infer: true });
  const environment = config.get('NODE_ENV', { infer: true });
  const frontendUrl = config.get('FRONTEND_URL', { infer: true });

  configureApp(app, frontendUrl);

  await app.listen(port);

  new Logger('Bootstrap').log(startupMessage(port, environment));
}

await bootstrap();
