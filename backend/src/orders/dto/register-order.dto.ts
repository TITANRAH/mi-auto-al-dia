import { IsIntBetween } from '../../common/validation/int-between.js';
import { UpdateOrderDto } from './update-order.dto.js';

const MAX_ID = 2_147_483_647;

export class RegisterOrderDto extends UpdateOrderDto {
  @IsIntBetween(1, MAX_ID, 'Elige un diagnóstico de la lista')
  diagnosticTypeId!: number;
}
