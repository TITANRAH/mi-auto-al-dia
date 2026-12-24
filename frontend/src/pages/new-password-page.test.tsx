import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';

const CHECK = 'POST /auth/links/check';
const RESET = 'POST /auth/password-reset';
const INVALID = 'El enlace no es válido o ya venció';

async function fill(password: string, confirmation: string) {
  await userEvent.type(
    await screen.findByLabelText('Contraseña nueva'),
    password,
  );
  await userEvent.type(
    screen.getByLabelText('Repite la contraseña'),
    confirmation,
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Guardar contraseña' }),
  );
}

describe('NewPasswordPage', () => {
  it('RF-06: lee el código después de # y guarda la contraseña nueva', async () => {
    const api = mockApi({
      [CHECK]: { status: 200, body: { valid: true } },
      [RESET]: { status: 204 },
    });
    renderApp('/nueva-contrasena#codigo123');

    await fill('Clave1234', 'Clave1234');

    expect(
      await screen.findByText('Contraseña guardada. Ya puedes iniciar sesión.'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('path')).toHaveTextContent('/iniciar-sesion');
    expect(api.bodyOf(CHECK)).toEqual({
      token: 'codigo123',
      type: 'RECUPERACION',
    });
    expect(api.bodyOf(RESET)).toEqual({
      token: 'codigo123',
      password: 'Clave1234',
    });
  });

  it.each([
    ['vencido', '/nueva-contrasena#codigo123'],
    ['sin código', '/nueva-contrasena'],
  ])('RF-06: con un enlace %s ofrece pedir otro', async (_name, path) => {
    mockApi({ [CHECK]: { status: 200, body: { valid: false } } });
    renderApp(path);

    expect(await screen.findByText(INVALID)).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Pedir otro enlace' }),
    ).toHaveAttribute('href', '/recuperar-contrasena');
    expect(screen.queryByLabelText('Contraseña nueva')).not.toBeInTheDocument();
  });

  it('RF-07: exige las reglas y que las dos contraseñas coincidan', async () => {
    const api = mockApi({ [CHECK]: { status: 200, body: { valid: true } } });
    renderApp('/nueva-contrasena#codigo123');

    await fill('Clave1234', 'Clave12345');
    expect(
      screen.getByLabelText('Repite la contraseña'),
    ).toHaveAccessibleDescription('Las contraseñas no coinciden');

    await userEvent.clear(screen.getByLabelText('Contraseña nueva'));
    await userEvent.type(
      screen.getByLabelText('Contraseña nueva'),
      'solotexto',
    );
    expect(
      screen.getByLabelText('Contraseña nueva'),
    ).toHaveAccessibleDescription(
      'La contraseña debe tener al menos un número',
    );
    expect(api.bodyOf(RESET)).toBeUndefined();
  });

  it('RF-06: si el enlace deja de servir al guardar, muestra el motivo', async () => {
    mockApi({
      [CHECK]: { status: 200, body: { valid: true } },
      [RESET]: { status: 400, body: { message: INVALID } },
    });
    renderApp('/nueva-contrasena#codigo123');

    await fill('Clave1234', 'Clave1234');

    expect(await screen.findByRole('alert')).toHaveTextContent(INVALID);
    expect(
      screen.getByRole('link', { name: 'Pedir otro enlace' }),
    ).toBeInTheDocument();
  });

  it('RF-15: si no se pudo revisar el enlace, permite reintentar', async () => {
    const api = mockApi();
    renderApp('/nueva-contrasena#codigo123');
    const retry = await screen.findByRole('button', { name: 'Reintentar' });

    api.reply(CHECK, { status: 200, body: { valid: true } });
    await userEvent.click(retry);

    expect(
      await screen.findByLabelText('Contraseña nueva'),
    ).toBeInTheDocument();
  });
});
