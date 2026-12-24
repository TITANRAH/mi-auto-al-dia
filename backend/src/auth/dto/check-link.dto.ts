import { IsEnum, IsString } from 'class-validator';
import { TokenType } from '../../generated/prisma/client.js';

export class CheckLinkDto {
  @IsString({ message: 'Falta el código del enlace' })
  token!: string;

  @IsEnum(TokenType, { message: 'El tipo de enlace no es válido' })
  type!: TokenType;
}
