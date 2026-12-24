import 'reflect-metadata';
import { plainToInstance, Type } from 'class-transformer';
import {
  IsDefined,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsUrl,
  Matches,
  Max,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export enum Environment {
  Development = 'development',
  Test = 'test',
  Production = 'production',
}

export class EnvironmentVariables {
  @Type(() => Number)
  @IsInt({ message: 'PORT debe ser un número entero' })
  @Min(1, { message: 'PORT debe estar entre 1 y 65535' })
  @Max(65535, { message: 'PORT debe estar entre 1 y 65535' })
  PORT: number = 3000;

  @IsDefined({ message: 'NODE_ENV es obligatoria' })
  @IsEnum(Environment, {
    message: 'NODE_ENV debe ser development, test o production',
  })
  NODE_ENV!: Environment;

  @IsDefined({ message: 'FRONTEND_URL es obligatoria' })
  @IsUrl(
    { require_tld: false },
    { message: 'FRONTEND_URL debe ser una URL válida' },
  )
  FRONTEND_URL!: string;

  @IsDefined({ message: 'DATABASE_URL es obligatoria' })
  @Matches(/^postgres(ql)?:\/\/\S+$/, {
    message:
      'DATABASE_URL debe ser una dirección de PostgreSQL (postgres:// o postgresql://)',
  })
  DATABASE_URL!: string;

  @IsDefined({ message: 'JWT_SECRET es obligatoria' })
  @MinLength(32, {
    message: 'JWT_SECRET debe tener al menos 32 caracteres',
  })
  JWT_SECRET!: string;

  @IsDefined({ message: 'RESEND_API_KEY es obligatoria' })
  @IsNotEmpty({ message: 'RESEND_API_KEY no puede estar vacía' })
  RESEND_API_KEY!: string;

  @IsDefined({ message: 'MAIL_FROM es obligatoria' })
  @IsEmail(
    { allow_display_name: true },
    { message: 'MAIL_FROM debe ser un correo válido' },
  )
  MAIL_FROM!: string;
}

export function validateEnv(
  config: Record<string, unknown>,
): EnvironmentVariables {
  const env = plainToInstance(EnvironmentVariables, config);
  const errors = validateSync(env, { stopAtFirstError: true });

  if (errors.length > 0) {
    const messages = errors.flatMap((error) =>
      Object.values(error.constraints ?? {}),
    );
    throw new Error(`Configuración inválida: ${messages.join('; ')}`);
  }

  return env;
}
