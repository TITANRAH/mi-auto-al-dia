import { IsString } from 'class-validator';
import { IsPassword } from '../../common/validation/password-rules.js';

export class ResetPasswordDto {
  @IsString({ message: 'Falta el código del enlace' })
  token!: string;

  @IsPassword()
  password!: string;
}
