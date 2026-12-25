import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';
import { brands, camila, vehicle } from '../test/workshop-data';

const PATH = '/taller/clientes/7/vehiculos/nuevo';
const CLIENT = 'GET /clients/7';
const BRANDS = 'GET /brands';
const CREATE = 'POST /clients/7/vehicles';
const loaded = {
  [CLIENT]: { status: 200, body: camila },
  [BRANDS]: { status: 200, body: brands },
};

const modelNames = () =>
  within(screen.getByLabelText('Modelo'))
    .getAllByRole('option')
    .map((option) => option.textContent);

const send = () =>
  userEvent.click(screen.getByRole('button', { name: 'Registrar vehículo' }));

async function fillAndSend() {
  await userEvent.type(await screen.findByLabelText('Patente'), 'kxtr-21');
  await userEvent.selectOptions(screen.getByLabelText('Marca'), 'Toyota');
  await userEvent.selectOptions(screen.getByLabelText('Modelo'), 'Yaris');
  await userEvent.type(screen.getByLabelText('Año'), '2018');
  await send();
}

describe('NewVehiclePage', () => {
  it('RF-01, RF-02: registra y vuelve a la ficha del cliente', async () => {
    const api = mockApi({
      ...loaded,
      [CREATE]: { status: 201, body: vehicle },
      'GET /clients/7/vehicles': { status: 200, body: [vehicle] },
    });
    renderApp(PATH, 'TALLER');

    await fillAndSend();

    expect(await screen.findByText('Vehículo registrado.')).toBeInTheDocument();
    expect(await screen.findByText('KXTR21')).toBeInTheDocument();
    expect(screen.getByTestId('path')).toHaveTextContent('/taller/clientes/7');
    expect(api.bodyOf(CREATE)).toEqual({
      plate: 'KXTR21',
      modelId: 21,
      year: 2018,
      color: null,
    });
  });

  it('RF-04: muestra solo los modelos de la marca y se vacían al cambiarla', async () => {
    mockApi(loaded);
    renderApp(PATH, 'TALLER');
    const brand = await screen.findByLabelText('Marca');

    expect(screen.getByLabelText('Modelo')).toBeDisabled();
    await userEvent.selectOptions(brand, 'Toyota');
    expect(modelNames()).toEqual(['Elige un modelo', 'Corolla', 'Yaris']);
    await userEvent.selectOptions(screen.getByLabelText('Modelo'), 'Yaris');
    await userEvent.selectOptions(brand, 'Chevrolet');

    expect(modelNames()).toEqual(['Elige un modelo', 'Sail']);
    expect(screen.getByLabelText('Modelo')).toHaveValue('');
    await send();
    expect(screen.getByLabelText('Modelo')).toHaveAccessibleDescription(
      'Elige un modelo de la lista',
    );
  });

  it('RF-03: con una patente repetida muestra el motivo y conserva lo escrito', async () => {
    const message = 'Esta patente ya está registrada en tu taller';
    mockApi({ ...loaded, [CREATE]: { status: 409, body: { message } } });
    renderApp(PATH, 'TALLER');

    await fillAndSend();

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(screen.getByLabelText('Modelo')).toHaveValue('21');
  });

  it('RF-13: vacío muestra los errores y no envía nada', async () => {
    const api = mockApi(loaded);
    renderApp(PATH, 'TALLER');
    await screen.findByLabelText('Patente');

    await send();

    expect(screen.getByLabelText('Patente')).toHaveAccessibleDescription(
      'Ingresa una patente válida, por ejemplo KXTR21 o BB1234',
    );
    expect(screen.getByLabelText('Marca')).toBeInvalid();
    expect(screen.getByLabelText('Año')).toBeInvalid();
    expect(api.bodyOf(CREATE)).toBeUndefined();
  });

  it('RF-01: con un cliente de otro taller muestra que no existe', async () => {
    mockApi({
      ...loaded,
      [CLIENT]: { status: 404, body: { message: 'El cliente no existe' } },
    });
    renderApp(PATH, 'TALLER');

    expect(await screen.findByText('El cliente no existe')).toBeInTheDocument();
    expect(screen.queryByLabelText('Patente')).not.toBeInTheDocument();
  });
});
