import { loginSchema, passwordSchema } from './account-schemas';

function messages(result: { error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe('loginSchema', () => {
  it('RF-01: ordena el correo y conserva la contraseña tal como se escribió', () => {
    expect(
      loginSchema.parse({
        email: ' Diego@TCcars.Example ',
        password: ' Clave1 ',
      }),
    ).toEqual({ email: 'diego@tccars.example', password: ' Clave1 ' });
  });

  it('RF-15: pide el correo y la contraseña con un mensaje por campo', () => {
    expect(
      messages(loginSchema.safeParse({ email: 'diego', password: '' })),
    ).toEqual(['Ingresa un correo válido', 'Ingresa tu contraseña']);
  });
});

describe('passwordSchema', () => {
  it.each(['Abcdefg1', `a1${'x'.repeat(70)}`, 'ñandú2027'])(
    'RF-07: acepta "%s"',
    (password) => {
      expect(passwordSchema.safeParse(password).success).toBe(true);
    },
  );

  it.each([
    ['Abcde1', 'La contraseña debe tener al menos 8 caracteres'],
    [
      `a1${'x'.repeat(71)}`,
      'La contraseña debe tener como máximo 72 caracteres',
    ],
    ['12345678', 'La contraseña debe tener al menos una letra'],
    ['abcdefgh', 'La contraseña debe tener al menos un número'],
  ])('RF-07: rechaza "%s"', (password, message) => {
    expect(messages(passwordSchema.safeParse(password))).toEqual([message]);
  });
});
