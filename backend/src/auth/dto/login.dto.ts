import { Transform } from 'class-transformer';
import { IsEmail, MinLength } from 'class-validator';
import { normalizeEmail } from '../../common/validation/email.js';

export class LoginDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeEmail(value) : value,
  )
  @IsEmail({}, { message: 'Ingresa un correo válido' })
  email!: string;

  @MinLength(1, { message: 'Ingresa tu contraseña' })
  password!: string;
}
