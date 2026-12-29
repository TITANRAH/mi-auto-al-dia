import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';
import { diagnosticTypes, order, vehicle } from '../test/workshop-data';

const PATH = '/taller/vehiculos/3/ordenes/nueva';
const VEHICLE = 'GET /vehicles/3';
const TYPES = 'GET /diagnostic-types';
const CREATE = 'POST /vehicles/3/orders';
const NO_SERVER = 'No pudimos conectar con el servidor. Intenta nuevamente.';
const loaded = {
  [VEHICLE]: { status: 200, body: vehicle },
  [TYPES]: { status: 200, body: diagnosticTypes },
};

const send = () =>
  userEvent.click(screen.getByRole('button', { name: 'Registrar orden' }));

async function fillAndSend() {
  await userEvent.selectOptions(
    await screen.findByLabelText('Tipo de diagnóstico'),
    '4',
  );
  await userEvent.type(screen.getByLabelText('Kilometraje'), '85000');
  await userEvent.type(
    screen.getByLabelText('Problema informado'),
    'Ruido al frenar',
  );
  await send();
}

describe('NewOrderPage', () => {
  it('RF-01: registra la orden y la abre con el aviso', async () => {
    const api = mockApi({
      ...loaded,
      [CREATE]: { status: 201, body: order },
      'GET /orders/41': { status: 200, body: order },
    });
    renderApp(PATH, 'TALLER');

    await fillAndSend();

    expect(await screen.findByText('Orden registrada.')).toBeInTheDocument();
    expect(screen.getByTestId('path')).toHaveTextContent('/taller/ordenes/41');
    expect(api.bodyOf(CREATE)).toEqual({
      diagnosticTypeId: 4,
      mileage: 85000,
      reportedProblem: 'Ruido al frenar',
      receptionNotes: null,
    });
  });

  it('RF-01: destaca la patente y muestra el vehículo y su cliente', async () => {
    mockApi(loaded);
    renderApp(PATH, 'TALLER');

    expect(await screen.findByText('KXTR21')).toBeInTheDocument();
    expect(screen.getByText('Toyota Yaris 2018')).toBeInTheDocument();
    expect(screen.getByText('Cliente: Camila Soto')).toBeInTheDocument();
  });

  it('RF-03: ofrece solo los diagnósticos activos, con su precio', async () => {
    mockApi(loaded);
    renderApp(PATH, 'TALLER');

    const select = await screen.findByLabelText('Tipo de diagnóstico');

    expect(
      within(select)
        .getAllByRole('option')
        .map((option) => option.textContent),
    ).toEqual([
      'Elige un diagnóstico',
      'Diagnóstico general: $15.000',
      'Escáner eléctrico: $25.000',
    ]);
  });

  it('RF-03: sin diagnósticos activos muestra el enlace en vez del formulario', async () => {
    mockApi({
      ...loaded,
      [TYPES]: { status: 200, body: [diagnosticTypes[2]] },
    });
    renderApp(PATH, 'TALLER');

    expect(
      await screen.findByText(
        'Necesitas al menos un diagnóstico activo para registrar órdenes',
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Ir a mis diagnósticos' }),
    ).toHaveAttribute('href', '/taller/diagnosticos');
    expect(screen.queryByLabelText('Kilometraje')).not.toBeInTheDocument();
  });

  it('RF-01, RF-11: vacío muestra el error de cada campo y no envía', async () => {
    const api = mockApi(loaded);
    renderApp(PATH, 'TALLER');
    await screen.findByLabelText('Kilometraje');

    await send();

    expect(
      screen.getByLabelText('Tipo de diagnóstico'),
    ).toHaveAccessibleDescription('Elige un diagnóstico de la lista');
    expect(screen.getByLabelText('Kilometraje')).toHaveAccessibleDescription(
      'Ingresa un kilometraje entre 0 y 999.999, sin decimales',
    );
    expect(
      screen.getByLabelText('Problema informado'),
    ).toHaveAccessibleDescription(
      'Ingresa el problema informado, con un máximo de 1.000 caracteres',
    );
    expect(screen.getByLabelText('Estado de recepción (opcional)')).toBeValid();
    expect(api.bodyOf(CREATE)).toBeUndefined();
  });

  it.each([
    {
      caso: 'el vehículo ya tiene una orden abierta',
      reply: {
        status: 409,
        body: { message: 'Este vehículo ya tiene una orden abierta' },
      },
      message: 'Este vehículo ya tiene una orden abierta',
    },
    {
      caso: 'el servidor no responde',
      reply: { status: 0 },
      message: NO_SERVER,
    },
  ])(
    'RF-05, RF-11: si $caso, muestra el motivo y conserva lo escrito',
    async ({ reply, message }) => {
      mockApi({ ...loaded, [CREATE]: reply });
      renderApp(PATH, 'TALLER');

      await fillAndSend();

      expect(await screen.findByRole('alert')).toHaveTextContent(message);
      expect(screen.getByLabelText('Kilometraje')).toHaveValue('85000');
      expect(screen.getByLabelText('Problema informado')).toHaveValue(
        'Ruido al frenar',
      );
    },
  );

  it('RF-01: con un vehículo de otro taller muestra que no existe', async () => {
    mockApi({
      ...loaded,
      [VEHICLE]: { status: 404, body: { message: 'El vehículo no existe' } },
    });
    renderApp(PATH, 'TALLER');

    expect(
      await screen.findByText('El vehículo no existe'),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Kilometraje')).not.toBeInTheDocument();
  });

  it('RF-10: un cliente no puede abrir el formulario', async () => {
    const api = mockApi({ 'GET /me/vehicles': { status: 200, body: [] } });
    renderApp(PATH, 'CLIENTE');

    expect(screen.getByTestId('path')).not.toHaveTextContent(PATH);
    expect(api.calls.map(({ route }) => route)).not.toContain(VEHICLE);
  });
});
