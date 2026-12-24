import { Transform } from 'class-transformer';
import { IsOptional, Length, Matches } from 'class-validator';
import {
  normalizePhone,
  PHONE_MESSAGE,
  PHONE_PATTERN,
} from '../../common/validation/phone.js';

export class UpdateProfileDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @Length(1, 100, { message: 'Ingresa un nombre de 1 a 100 caracteres' })
  name!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizePhone(value) : value,
  )
  @IsOptional()
  @Matches(PHONE_PATTERN, { message: PHONE_MESSAGE })
  phone?: string | null;
}
