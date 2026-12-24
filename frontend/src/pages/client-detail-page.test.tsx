import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';

const GET = 'GET /clients/7';
const SAVE = 'PATCH /clients/7';
const RESEND = 'POST /clients/7/invitation';
const invited = {
  id: 7,
  name: 'Ana Díaz',
  email: 'ana@prueba.example',
  phone: null,
  status: 'INVITADO',
};
const active = { ...invited, status: 'ACTIVO' };

const save = () =>
  userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

describe('ClientDetailPage', () => {
  it('RF-12, RF-13: un cliente activo tiene el correo bloqueado y no se puede invitar', async () => {
    const api = mockApi({
      [GET]: { status: 200, body: active },
      [SAVE]: { status: 200, body: { client: active, emailSent: null } },
    });
    renderApp('/taller/clientes/7', 'TALLER');

    expect(await screen.findByLabelText('Correo')).toBeDisabled();
    expect(screen.getByLabelText('Correo')).toHaveValue(active.email);
    expect(
      screen.queryByRole('button', { name: 'Reenviar invitación' }),
    ).not.toBeInTheDocument();
    await save();

    expect(await screen.findByText('Datos guardados.')).toBeInTheDocument();
    expect(api.bodyOf(SAVE)).toEqual({ name: 'Ana Díaz', phone: null });
  });

  it.each([
    [true, 'Datos guardados. Enviamos la invitación al correo nuevo.'],
    [false, 'Datos guardados, pero no pudimos enviar la invitación.'],
  ])(
    'RF-12: corrige el correo de un invitado (correo enviado: %s)',
    async (emailSent, text) => {
      const email = 'ana.diaz@prueba.example';
      const api = mockApi({
        [GET]: { status: 200, body: invited },
        [SAVE]: {
          status: 200,
          body: { client: { ...invited, email }, emailSent },
        },
      });
      renderApp('/taller/clientes/7', 'TALLER');

      const input = await screen.findByLabelText('Correo');
      await userEvent.clear(input);
      await userEvent.type(input, email);
      await save();

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(api.bodyOf(SAVE)).toEqual({
        name: 'Ana Díaz',
        phone: null,
        email,
      });
    },
  );

  it('RF-12: muestra el motivo si el correo ya está en uso', async () => {
    const message = 'Ese correo ya está en uso';
    mockApi({
      [GET]: { status: 200, body: invited },
      [SAVE]: { status: 409, body: { message } },
    });
    renderApp('/taller/clientes/7', 'TALLER');
    await screen.findByLabelText('Correo');

    await save();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });

  it.each([
    [true, 'Invitación enviada.'],
    [false, 'No pudimos enviar la invitación. Intenta nuevamente.'],
  ])(
    'RF-13: reenvía la invitación (correo enviado: %s)',
    async (emailSent, text) => {
      mockApi({
        [GET]: { status: 200, body: invited },
        [RESEND]: { status: 200, body: { emailSent } },
      });
      renderApp('/taller/clientes/7', 'TALLER');

      await userEvent.click(
        await screen.findByRole('button', { name: 'Reenviar invitación' }),
      );

      expect(await screen.findByText(text)).toBeInTheDocument();
    },
  );

  it('RF-11: un cliente de otro taller no existe', async () => {
    mockApi({
      [GET]: { status: 404, body: { message: 'El cliente no existe' } },
    });
    renderApp('/taller/clientes/7', 'TALLER');

    expect(await screen.findByText('El cliente no existe')).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Volver a clientes' }),
    ).toHaveAttribute('href', '/taller/clientes');
  });
});
