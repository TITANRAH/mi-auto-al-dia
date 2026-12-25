import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';
import { brands, vehicle } from '../test/workshop-data';

const PATH = '/taller/vehiculos/3';
const GET = 'GET /vehicles/3';
const SAVE = 'PATCH /vehicles/3';
const BRANDS = { 'GET /brands': { status: 200, body: brands } };

const save = () =>
  userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

describe('VehicleDetailPage', () => {
  it('RF-07: muestra los datos y corrige la patente', async () => {
    const saved = { ...vehicle, plate: 'BB1234' };
    const api = mockApi({
      ...BRANDS,
      [GET]: { status: 200, body: vehicle },
      [SAVE]: { status: 200, body: saved },
    });
    renderApp(PATH, 'TALLER');

    const plate = await screen.findByLabelText('Patente');
    expect(screen.getByLabelText('Marca')).toHaveValue('2');
    expect(screen.getByLabelText('Modelo')).toHaveValue('21');
    expect(screen.getByRole('link', { name: 'Camila Soto' })).toHaveAttribute(
      'href',
      '/taller/clientes/7',
    );
    await userEvent.clear(plate);
    await userEvent.type(plate, 'bb-1234');
    await save();

    expect(await screen.findByText('Datos guardados.')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'BB1234' }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Patente')).toHaveValue('BB1234');
    expect(api.bodyOf(SAVE)).toEqual({
      plate: 'BB1234',
      modelId: 21,
      year: 2018,
      color: 'Rojo',
    });
  });

  it('RF-07: con órdenes, la patente está bloqueada y lo demás se guarda', async () => {
    const withOrders = { ...vehicle, hasOrders: true };
    const api = mockApi({
      ...BRANDS,
      [GET]: { status: 200, body: withOrders },
      [SAVE]: { status: 200, body: { ...withOrders, color: 'Azul' } },
    });
    renderApp(PATH, 'TALLER');

    expect(await screen.findByLabelText('Patente')).toBeDisabled();
    const color = screen.getByLabelText('Color (opcional)');
    await userEvent.clear(color);
    await userEvent.type(color, 'Azul');
    await save();

    expect(await screen.findByText('Datos guardados.')).toBeInTheDocument();
    expect(api.bodyOf(SAVE)).toMatchObject({ plate: 'KXTR21', color: 'Azul' });
  });

  it('RF-06: un vehículo de otro taller no existe', async () => {
    mockApi({
      ...BRANDS,
      [GET]: { status: 404, body: { message: 'El vehículo no existe' } },
    });
    renderApp(PATH, 'TALLER');

    expect(
      await screen.findByText('El vehículo no existe'),
    ).toBeInTheDocument();
  });
});
