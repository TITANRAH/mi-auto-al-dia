import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';

const CREATE = 'POST /clients';
const ana = {
  id: 7,
  name: 'Ana Díaz',
  email: 'ana@prueba.example',
  phone: null,
  status: 'INVITADO',
};

async function fillAndSend() {
  await userEvent.type(screen.getByLabelText('Nombre'), 'Ana Díaz');
  await userEvent.type(screen.getByLabelText('Correo'), 'Ana@prueba.example');
  await userEvent.click(
    screen.getByRole('button', { name: 'Registrar cliente' }),
  );
}

describe('NewClientPage', () => {
  it.each([
    [
      'cliente nuevo',
      { linkedExisting: false, emailSent: true },
      'Cliente registrado. Le enviamos la invitación a su correo.',
    ],
    [
      'correo que no se pudo enviar',
      { linkedExisting: false, emailSent: false },
      'Cliente registrado, pero no pudimos enviar la invitación',
    ],
    [
      'cuenta de otro taller',
      { linkedExisting: true, emailSent: null },
      'Este cliente ya tenía una cuenta. Se vinculó a tu taller.',
    ],
    [
      'invitado de otro taller al que no le llegó el correo',
      { linkedExisting: true, emailSent: false },
      'Este cliente ya tenía una cuenta. Se vinculó a tu taller. No pudimos enviar la invitación.',
    ],
  ])(
    'RF-10: %s → lleva a la ficha con su aviso',
    async (_name, result, text) => {
      const api = mockApi({
        [CREATE]: { status: 201, body: { client: ana, ...result } },
        'GET /clients/7': { status: 200, body: ana },
      });
      renderApp('/taller/clientes/nuevo', 'TALLER');

      await fillAndSend();

      expect(await screen.findByText(text)).toBeInTheDocument();
      expect(
        await screen.findByRole('button', { name: 'Reenviar invitación' }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('path')).toHaveTextContent(
        '/taller/clientes/7',
      );
      expect(api.bodyOf(CREATE)).toEqual({
        name: 'Ana Díaz',
        email: 'ana@prueba.example',
        phone: null,
      });
    },
  );

  it('RF-10: si ya está registrado, muestra el motivo y conserva lo escrito', async () => {
    const message = 'Este cliente ya está registrado en tu taller';
    mockApi({ [CREATE]: { status: 409, body: { message } } });
    renderApp('/taller/clientes/nuevo', 'TALLER');

    await fillAndSend();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Nombre')).toHaveValue('Ana Díaz');
  });

  it('RF-15: con el formulario vacío muestra los errores y no envía nada', async () => {
    const api = mockApi();
    renderApp('/taller/clientes/nuevo', 'TALLER');

    await userEvent.click(
      screen.getByRole('button', { name: 'Registrar cliente' }),
    );

    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription(
      'Ingresa un nombre de 1 a 100 caracteres',
    );
    expect(screen.getByLabelText('Correo')).toHaveAccessibleDescription(
      'Ingresa un correo válido',
    );
    expect(api.calls).toHaveLength(0);
  });
});
