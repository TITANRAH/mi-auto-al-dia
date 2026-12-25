import { IsBoolean } from 'class-validator';
import { RawValue } from '../../common/validation/raw-value.js';

export class DiagnosticTypeStatusDto {
  @RawValue()
  @IsBoolean({ message: 'El estado no es válido' })
  active!: boolean;
}
