import { Equals, IsString } from 'class-validator';
import { IsPassword } from '../../common/validation/password-rules.js';

export class ActivateAccountDto {
  @IsString({ message: 'Falta el código del enlace' })
  token!: string;

  @IsPassword()
  password!: string;

  @Equals(true, {
    message: 'Debes aceptar el uso de tus datos para crear la cuenta',
  })
  acceptsDataUse!: unknown;
}
