import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';

const MESSAGE = 'Si el correo está registrado, te enviaremos un enlace.';

describe('PasswordRecoveryPage', () => {
  it('RF-05: se llega desde el inicio de sesión y muestra el mensaje del servidor', async () => {
    const api = mockApi({
      'POST /auth/password-recovery': {
        status: 200,
        body: { message: MESSAGE },
      },
    });
    renderApp('/iniciar-sesion');

    await userEvent.click(
      screen.getByRole('link', { name: '¿Olvidaste tu contraseña?' }),
    );
    await userEvent.type(screen.getByLabelText('Correo'), 'Ana@Prueba.example');
    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar enlace' }),
    );

    expect(await screen.findByText(MESSAGE)).toBeInTheDocument();
    expect(api.bodyOf('POST /auth/password-recovery')).toEqual({
      email: 'ana@prueba.example',
    });
  });

  it('RF-15: con un correo mal escrito no envía nada', async () => {
    const api = mockApi();
    renderApp('/recuperar-contrasena');

    await userEvent.type(screen.getByLabelText('Correo'), 'ana');
    await userEvent.click(
      screen.getByRole('button', { name: 'Enviar enlace' }),
    );

    expect(screen.getByLabelText('Correo')).toHaveAccessibleDescription(
      'Ingresa un correo válido',
    );
    expect(api.calls).toHaveLength(0);
  });
});
