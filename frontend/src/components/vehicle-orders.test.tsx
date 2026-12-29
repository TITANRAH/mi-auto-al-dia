import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';
import {
  brands,
  deliveredOrder,
  orderSummary,
  vehicle,
} from '../test/workshop-data';

const PATH = '/taller/vehiculos/3';
const ORDERS = 'GET /vehicles/3/orders';
const loaded = {
  'GET /vehicles/3': { status: 200, body: vehicle },
  'GET /brands': { status: 200, body: brands },
};

const newOrderLink = () => screen.queryByRole('link', { name: 'Nueva orden' });

describe('VehicleOrders', () => {
  it('RF-08: sin órdenes lo avisa y permite registrar la primera', async () => {
    mockApi({ ...loaded, [ORDERS]: { status: 200, body: [] } });
    renderApp(PATH, 'TALLER');

    expect(
      await screen.findByText('Este vehículo aún no tiene órdenes'),
    ).toBeInTheDocument();
    expect(newOrderLink()).toHaveAttribute(
      'href',
      '/taller/vehiculos/3/ordenes/nueva',
    );
  });

  it('RF-05, RF-08: con una orden abierta las muestra todas, sin "Nueva orden"', async () => {
    mockApi({
      ...loaded,
      [ORDERS]: { status: 200, body: [orderSummary, deliveredOrder] },
    });
    renderApp(PATH, 'TALLER');

    const [first, second] = await screen.findAllByRole('listitem');

    expect(first).toHaveTextContent('Orden N.º 41');
    expect(first).toHaveTextContent('Recibido');
    expect(first).toHaveTextContent('28-12-2026, 15:30');
    expect(second).toHaveTextContent('Orden N.º 12');
    expect(second).toHaveTextContent('Entregado');
    expect(screen.getByRole('link', { name: 'Orden N.º 41' })).toHaveAttribute(
      'href',
      '/taller/ordenes/41',
    );
    expect(newOrderLink()).not.toBeInTheDocument();
  });

  it('RF-05: si todas están entregadas, aparece "Nueva orden"', async () => {
    mockApi({ ...loaded, [ORDERS]: { status: 200, body: [deliveredOrder] } });
    renderApp(PATH, 'TALLER');

    expect(
      await screen.findByRole('link', { name: 'Orden N.º 12' }),
    ).toBeInTheDocument();
    expect(newOrderLink()).toBeInTheDocument();
  });

  it('RF-08: si las órdenes no cargan, la ficha sigue visible y se reintenta', async () => {
    const api = mockApi(loaded);
    renderApp(PATH, 'TALLER');

    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    expect(screen.getByLabelText('Patente')).toHaveValue('KXTR21');
    expect(newOrderLink()).not.toBeInTheDocument();
    api.reply(ORDERS, { status: 200, body: [] });
    await userEvent.click(retry);

    expect(
      await screen.findByText('Este vehículo aún no tiene órdenes'),
    ).toBeInTheDocument();
  });
});
