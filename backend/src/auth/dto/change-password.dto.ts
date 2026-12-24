import { MinLength } from 'class-validator';
import { IsPassword } from '../../common/validation/password-rules.js';

export class ChangePasswordDto {
  @MinLength(1, { message: 'Ingresa tu contraseña actual' })
  currentPassword!: string;

  @IsPassword()
  newPassword!: string;
}
