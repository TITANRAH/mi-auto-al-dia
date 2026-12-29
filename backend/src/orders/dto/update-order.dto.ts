import { Transform } from 'class-transformer';
import { IsOptional, Length, MaxLength } from 'class-validator';
import { IsIntBetween } from '../../common/validation/int-between.js';

const MAX_TEXT_LENGTH = 1000;

export class UpdateOrderDto {
  @IsIntBetween(
    0,
    999_999,
    'Ingresa un kilometraje entre 0 y 999.999, sin decimales',
  )
  mileage!: number;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @Length(1, MAX_TEXT_LENGTH, {
    message: 'Ingresa el problema informado, con un máximo de 1.000 caracteres',
  })
  reportedProblem!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsOptional()
  @MaxLength(MAX_TEXT_LENGTH, {
    message: 'El estado de recepción debe tener como máximo 1.000 caracteres',
  })
  receptionNotes?: string | null;
}
