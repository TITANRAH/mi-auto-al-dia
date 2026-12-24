import { validateSync } from 'class-validator';
import { IsPassword } from './password-rules.js';

class SampleDto {
  @IsPassword()
  password: unknown;
}

function messagesFor(password: unknown): string[] {
  const dto = new SampleDto();
  dto.password = password;
  return validateSync(dto).flatMap((error) =>
    Object.values(error.constraints ?? {}),
  );
}

describe('IsPassword', () => {
  it.each([
    ['8 caracteres', 'abcdefg1'],
    ['72 caracteres', `${'a'.repeat(71)}1`],
    ['la letra ñ', 'ñ1234567'],
  ])('RF-07: acepta una contraseña con %s', (_caso, password) => {
    expect(messagesFor(password)).toEqual([]);
  });

  it.each([
    ['abcdef1', 'La contraseña debe tener al menos 8 caracteres'],
    [
      `${'a'.repeat(72)}1`,
      'La contraseña debe tener como máximo 72 caracteres',
    ],
    ['12345678', 'La contraseña debe tener al menos una letra'],
    ['abcdefgh', 'La contraseña debe tener al menos un número'],
  ])('RF-07: rechaza "%s" e indica la regla: %s', (password, message) => {
    expect(messagesFor(password)).toEqual([message]);
  });

  it('RF-07: si fallan dos reglas, informa las dos', () => {
    expect(messagesFor('abc')).toHaveLength(2);
  });

  it('RF-07: rechaza un valor que no es texto', () => {
    expect(messagesFor(12345678)).not.toEqual([]);
  });
});
