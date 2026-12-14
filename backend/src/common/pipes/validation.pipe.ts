import { BadRequestException, ValidationPipe } from '@nestjs/common';
import type { ValidationError } from 'class-validator';

const WHITELIST_CONSTRAINT = 'whitelistValidation';

function toMessages(errors: ValidationError[]): string[] {
  return errors.flatMap((error) => {
    const messages = Object.entries(error.constraints ?? {}).map(
      ([constraint, message]) =>
        constraint === WHITELIST_CONSTRAINT
          ? `El campo "${error.property}" no está permitido`
          : message,
    );
    return [...messages, ...toMessages(error.children ?? [])];
  });
}

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: { enableImplicitConversion: true },
    exceptionFactory: (errors: ValidationError[]) =>
      new BadRequestException(toMessages(errors)),
  });
}
