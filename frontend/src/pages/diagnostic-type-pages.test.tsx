import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';

const LIST = 'GET /diagnostic-types';
const CREATE = 'POST /diagnostic-types';
const GET = 'GET /diagnostic-types/1';
const SAVE = 'PATCH /diagnostic-types/1';
const general = { id: 1, name: 'General', price: 15000, active: true };

describe('NewDiagnosticTypePage', () => {
  async function fillAndSend() {
    await userEvent.type(screen.getByLabelText('Nombre'), 'General');
    await userEvent.type(screen.getByLabelText('Precio'), '15000');
    await userEvent.click(
      screen.getByRole('button', { name: 'Crear diagnóstico' }),
    );
  }

  it('RF-08: crea y vuelve a la lista con un aviso', async () => {
    const api = mockApi({
      [CREATE]: { status: 201, body: general },
      [LIST]: { status: 200, body: [general] },
    });
    renderApp('/taller/diagnosticos/nuevo', 'TALLER');

    await fillAndSend();

    expect(await screen.findByText('Diagnóstico creado.')).toBeInTheDocument();
    expect(screen.getByTestId('path')).toHaveTextContent(
      '/taller/diagnosticos',
    );
    expect(api.bodyOf(CREATE)).toEqual({ name: 'General', price: 15000 });
  });

  it('RF-08: si el nombre se repite, muestra el motivo y conserva lo escrito', async () => {
    const message = 'Ya tienes un diagnóstico con ese nombre';
    mockApi({ [CREATE]: { status: 409, body: { message } } });
    renderApp('/taller/diagnosticos/nuevo', 'TALLER');

    await fillAndSend();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Precio')).toHaveValue('15000');
  });

  it('RF-13: vacío muestra los errores y no envía nada', async () => {
    const api = mockApi();
    renderApp('/taller/diagnosticos/nuevo', 'TALLER');

    await userEvent.click(
      screen.getByRole('button', { name: 'Crear diagnóstico' }),
    );

    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription(
      'Ingresa un nombre de 1 a 80 caracteres',
    );
    expect(screen.getByLabelText('Precio')).toHaveAccessibleDescription(
      'Ingresa un precio entre $0 y $9.999.999, sin decimales',
    );
    expect(api.calls).toHaveLength(0);
  });
});

describe('DiagnosticTypeDetailPage', () => {
  it('RF-10: cambia el precio y vuelve a la lista con un aviso', async () => {
    const saved = { ...general, price: 18000 };
    const api = mockApi({
      [GET]: { status: 200, body: general },
      [SAVE]: { status: 200, body: saved },
      [LIST]: { status: 200, body: [saved] },
    });
    renderApp('/taller/diagnosticos/1', 'TALLER');

    const price = await screen.findByLabelText('Precio');
    expect(price).toHaveValue('15000');
    await userEvent.clear(price);
    await userEvent.type(price, '18000');
    await userEvent.click(
      screen.getByRole('button', { name: 'Guardar cambios' }),
    );

    expect(await screen.findByText('Datos guardados.')).toBeInTheDocument();
    expect(await screen.findByText('$18.000')).toBeInTheDocument();
    expect(api.bodyOf(SAVE)).toEqual({ name: 'General', price: 18000 });
  });

  it('RF-10: un diagnóstico de otro taller no existe', async () => {
    mockApi({
      [GET]: { status: 404, body: { message: 'El diagnóstico no existe' } },
    });
    renderApp('/taller/diagnosticos/1', 'TALLER');

    expect(
      await screen.findByText('El diagnóstico no existe'),
    ).toBeInTheDocument();
  });
});
