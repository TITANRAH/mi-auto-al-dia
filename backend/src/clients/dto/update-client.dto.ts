import { Transform } from 'class-transformer';
import { IsEmail, IsOptional, MaxLength } from 'class-validator';
import { UpdateProfileDto } from '../../auth/dto/update-profile.dto.js';
import { normalizeEmail } from '../../common/validation/email.js';

export class UpdateClientDto extends UpdateProfileDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizeEmail(value) : value,
  )
  @IsOptional()
  @IsEmail({}, { message: 'Ingresa un correo válido' })
  @MaxLength(120, {
    message: 'El correo debe tener como máximo 120 caracteres',
  })
  email?: string;
}
