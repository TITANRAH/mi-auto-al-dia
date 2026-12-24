import { Transform } from 'class-transformer';
import { IsString, Matches } from 'class-validator';

export class ListClientsDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: 'La búsqueda no es válida' })
  search = '';

  @Matches(/^[1-9]\d{0,4}$/, { message: 'La página no es válida' })
  page = '1';
}
