import { Transform } from 'class-transformer';
import { Length } from 'class-validator';
import { IsIntBetween } from '../../common/validation/int-between.js';

export class DiagnosticTypeDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @Length(1, 80, { message: 'Ingresa un nombre de 1 a 80 caracteres' })
  name!: string;

  @IsIntBetween(
    0,
    9_999_999,
    'Ingresa un precio entre $0 y $9.999.999, sin decimales',
  )
  price!: number;
}
