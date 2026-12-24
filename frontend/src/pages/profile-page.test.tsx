import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';

const ME = 'GET /auth/me';
const SAVE = 'PATCH /auth/me';
const PASSWORD = 'PUT /auth/me/password';
const camila = {
  id: 3,
  name: 'Camila Soto',
  email: 'camila@prueba.example',
  phone: null,
  role: 'CLIENTE',
};

const saveData = () =>
  userEvent.click(screen.getByRole('button', { name: 'Guardar datos' }));

async function changePassword() {
  await userEvent.type(
    await screen.findByLabelText('Contraseña actual'),
    'Clave1234',
  );
  await userEvent.type(screen.getByLabelText('Contraseña nueva'), 'Nueva1234');
  await userEvent.type(
    screen.getByLabelText('Repite la contraseña'),
    'Nueva1234',
  );
  await userEvent.click(
    screen.getByRole('button', { name: 'Cambiar contraseña' }),
  );
}

describe('ProfilePage', () => {
  it('RF-04: sin sesión lleva al inicio de sesión', () => {
    mockApi();
    renderApp('/perfil');

    expect(screen.getByTestId('path')).toHaveTextContent('/iniciar-sesion');
  });

  it('RF-08: muestra los datos con el correo bloqueado', async () => {
    mockApi({ [ME]: { status: 200, body: camila } });
    renderApp('/cliente', 'CLIENTE');
    await userEvent.click(screen.getByRole('link', { name: 'Mi perfil' }));

    expect(await screen.findByLabelText('Nombre')).toHaveValue('Camila Soto');
    expect(screen.getByLabelText('Correo')).toHaveValue(camila.email);
    expect(screen.getByLabelText('Correo')).toBeDisabled();
  });

  it('RF-08: guarda el teléfono con +569 y muestra el aviso', async () => {
    const saved = { ...camila, phone: '+56912345678' };
    const api = mockApi({
      [ME]: { status: 200, body: camila },
      [SAVE]: { status: 200, body: saved },
    });
    renderApp('/perfil', 'CLIENTE');

    await userEvent.type(
      await screen.findByLabelText('Teléfono (opcional)'),
      '9 1234 5678',
    );
    await saveData();

    expect(await screen.findByText('Datos guardados.')).toBeInTheDocument();
    expect(screen.getByLabelText('Teléfono (opcional)')).toHaveValue(
      '+56912345678',
    );
    expect(api.bodyOf(SAVE)).toEqual({
      name: 'Camila Soto',
      phone: '+56912345678',
    });
  });

  it('RF-08: muestra el error de cada campo y no envía nada', async () => {
    const api = mockApi({ [ME]: { status: 200, body: camila } });
    renderApp('/perfil', 'TALLER');

    await userEvent.clear(await screen.findByLabelText('Nombre'));
    await userEvent.type(screen.getByLabelText('Teléfono (opcional)'), '123');
    await saveData();

    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription(
      'Ingresa un nombre de 1 a 100 caracteres',
    );
    expect(
      screen.getByLabelText('Teléfono (opcional)'),
    ).toHaveAccessibleDescription(
      'Ingresa un celular válido, por ejemplo +56912345678',
    );
    expect(api.bodyOf(SAVE)).toBeUndefined();
  });

  it('RF-09: cambia la contraseña, limpia los campos y sigue en la página', async () => {
    const api = mockApi({
      [ME]: { status: 200, body: camila },
      [PASSWORD]: { status: 204 },
    });
    renderApp('/perfil', 'CLIENTE');

    await changePassword();

    expect(await screen.findByText('Contraseña cambiada.')).toBeInTheDocument();
    expect(screen.getByLabelText('Contraseña actual')).toHaveValue('');
    expect(api.bodyOf(PASSWORD)).toEqual({
      currentPassword: 'Clave1234',
      newPassword: 'Nueva1234',
    });
  });

  it('RF-09: la contraseña actual incorrecta se muestra en su campo', async () => {
    const message = 'La contraseña actual no es correcta';
    mockApi({
      [ME]: { status: 200, body: camila },
      [PASSWORD]: { status: 400, body: { message } },
    });
    renderApp('/perfil', 'CLIENTE');

    await changePassword();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(
      screen.getByLabelText('Contraseña actual'),
    ).toHaveAccessibleDescription(message);
  });
});
