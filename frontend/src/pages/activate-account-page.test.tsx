import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readToken } from '../lib/token-storage';
import { mockApi, renderApp } from '../test/render-app';

const CHECK = 'POST /auth/links/check';
const ACTIVATE = 'POST /auth/account-activation';
const VALID = { status: 200, body: { valid: true } };

async function fillPasswords() {
  await userEvent.type(await screen.findByLabelText('Contraseña'), 'Clave1234');
  await userEvent.type(
    screen.getByLabelText('Repite la contraseña'),
    'Clave1234',
  );
}

const send = () =>
  userEvent.click(screen.getByRole('button', { name: 'Crear cuenta' }));

describe('ActivateAccountPage', () => {
  it('RF-14: crea la contraseña, acepta el uso de datos y va al inicio de sesión', async () => {
    const api = mockApi({ [CHECK]: VALID, [ACTIVATE]: { status: 204 } });
    renderApp('/activar-cuenta#codigo123');

    await fillPasswords();
    await userEvent.click(screen.getByRole('checkbox'));
    await send();

    expect(
      await screen.findByText('Cuenta creada. Ya puedes iniciar sesión.'),
    ).toBeInTheDocument();
    expect(api.bodyOf(CHECK)).toEqual({
      token: 'codigo123',
      type: 'INVITACION',
    });
    expect(api.bodyOf(ACTIVATE)).toEqual({
      token: 'codigo123',
      password: 'Clave1234',
      acceptsDataUse: true,
    });
  });

  it('RF-14: sin aceptar el uso de datos no envía nada', async () => {
    const api = mockApi({ [CHECK]: VALID });
    renderApp('/activar-cuenta#codigo123');

    await fillPasswords();
    await send();

    expect(screen.getByRole('checkbox')).toHaveAccessibleDescription(
      'Debes aceptar el uso de tus datos para crear la cuenta',
    );
    expect(api.bodyOf(ACTIVATE)).toBeUndefined();
  });

  it('RF-14: con una invitación que no sirve, pide hablar con el taller', async () => {
    mockApi({ [CHECK]: { status: 200, body: { valid: false } } });
    renderApp('/activar-cuenta#codigo123');

    expect(
      await screen.findByText(
        'El enlace no es válido o ya venció. Pide a tu taller que te envíe otra invitación.',
      ),
    ).toBeInTheDocument();
  });

  it('RF-14: si había otra sesión abierta en el navegador, la cierra', async () => {
    mockApi({ [CHECK]: VALID, [ACTIVATE]: { status: 204 } });
    renderApp('/activar-cuenta#codigo123', 'TALLER');

    await fillPasswords();
    await userEvent.click(screen.getByRole('checkbox'));
    await send();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
    expect(readToken()).toBeNull();
  });
});
