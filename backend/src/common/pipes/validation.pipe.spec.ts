import { BadRequestException, type ArgumentMetadata } from '@nestjs/common';
import { IsInt, IsString, Min } from 'class-validator';
import { createValidationPipe } from './validation.pipe.js';

class SampleDto {
  @IsString({ message: 'El nombre debe ser texto' })
  name!: string;

  @IsInt({ message: 'El kilometraje debe ser un número entero' })
  @Min(0, { message: 'El kilometraje no puede ser negativo' })
  mileage!: number;
}

const metadata: ArgumentMetadata = { type: 'body', metatype: SampleDto };

async function getErrorMessages(body: object): Promise<unknown> {
  const pipe = createValidationPipe();
  try {
    await pipe.transform(body, metadata);
  } catch (error) {
    expect(error).toBeInstanceOf(BadRequestException);
    const response = (error as BadRequestException).getResponse();
    return (response as { message: unknown }).message;
  }
  throw new Error('Se esperaba un error 400 y el pipe no lo lanzó');
}

describe('createValidationPipe', () => {
  it('RF-02: dos campos inválidos devuelven una lista con dos mensajes en español', async () => {
    const messages = await getErrorMessages({ mileage: -5 });
    expect(messages).toEqual([
      'El nombre debe ser texto',
      'El kilometraje no puede ser negativo',
    ]);
  });

  it('RF-02: un campo no declarado en el DTO se rechaza con un mensaje en español', async () => {
    const messages = await getErrorMessages({
      name: 'Ana',
      mileage: 1000,
      extra: 'x',
    });
    expect(messages).toEqual(['El campo "extra" no está permitido']);
  });

  it('RF-02: convierte "85000" en el número 85000 y lo acepta', async () => {
    const pipe = createValidationPipe();
    const result: unknown = await pipe.transform(
      { name: 'Ana', mileage: '85000' },
      metadata,
    );
    expect(result).toBeInstanceOf(SampleDto);
    expect((result as SampleDto).mileage).toBe(85000);
  });
});
