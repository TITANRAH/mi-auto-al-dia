import { Matches } from 'class-validator';

export class ListOrdersDto {
  @Matches(/^[1-9]\d{0,4}$/, { message: 'La página no es válida' })
  page = '1';
}
