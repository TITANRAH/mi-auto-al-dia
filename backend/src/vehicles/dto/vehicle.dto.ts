import { Transform } from 'class-transformer';
import { IsOptional, Matches, MaxLength } from 'class-validator';
import { IsIntBetween } from '../../common/validation/int-between.js';
import {
  normalizePlate,
  PLATE_MESSAGE,
  PLATE_PATTERN,
} from '../../common/validation/plate.js';
import { IsVehicleYear } from '../../common/validation/vehicle-year.js';

const MAX_ID = 2_147_483_647;

export class VehicleDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? normalizePlate(value) : value,
  )
  @Matches(PLATE_PATTERN, { message: PLATE_MESSAGE })
  plate!: string;

  @IsIntBetween(1, MAX_ID, 'Elige un modelo de la lista')
  modelId!: number;

  @IsVehicleYear()
  year!: number;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || null : value,
  )
  @IsOptional()
  @MaxLength(30, { message: 'El color debe tener como máximo 30 caracteres' })
  color?: string | null;
}
