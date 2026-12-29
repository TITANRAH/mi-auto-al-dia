import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';
import { orderSummary } from '../test/workshop-data';

const PATH = '/taller';
const page = (items: unknown[], total = items.length, number = 1) => ({
  status: 200,
  body: { items, total, page: number, pageSize: 20 },
});

describe('WorkshopDashboardPage', () => {
  it('RF-08: muestra las órdenes abiertas en el orden recibido y enlaza a cada una', async () => {
    const older = {
      ...orderSummary,
      id: 40,
      vehicle: { id: 5, plate: 'BB1234' },
      status: { id: 5, name: 'En reparación' },
    };
    mockApi({ 'GET /orders?page=1': page([orderSummary, older]) });
    renderApp(PATH, 'TALLER');

    const [first, second] = await screen.findAllByRole('listitem');

    expect(
      screen.getByRole('heading', { level: 1, name: 'Panel del taller' }),
    ).toBeInTheDocument();
    expect(
      within(first).getByRole('link', { name: 'Orden N.º 41' }),
    ).toHaveAttribute('href', '/taller/ordenes/41');
    expect(first).toHaveTextContent('KXTR21');
    expect(first).toHaveTextContent('Camila Soto');
    expect(first).toHaveTextContent('Recibido');
    expect(first).toHaveTextContent('28-12-2026, 15:30');
    expect(second).toHaveTextContent('Orden N.º 40');
    expect(second).toHaveTextContent('En reparación');
  });

  it('RF-08: cambia de página', async () => {
    mockApi({
      'GET /orders?page=1': page([orderSummary], 21),
      'GET /orders?page=2': page([orderSummary], 21, 2),
    });
    renderApp(PATH, 'TALLER');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Siguiente' }),
    );

    expect(await screen.findByText('Página 2 de 2')).toBeInTheDocument();
    expect(screen.getByTestId('path')).toHaveTextContent('/taller?pagina=2');
  });

  it('RF-08: sin órdenes abiertas explica cómo registrarlas', async () => {
    mockApi({ 'GET /orders?page=1': page([]) });
    renderApp(PATH, 'TALLER');

    expect(
      await screen.findByText(
        'No tienes órdenes abiertas. Regístralas desde la ficha de un vehículo.',
      ),
    ).toBeInTheDocument();
  });

  it('RF-11: si el servidor no responde, permite reintentar', async () => {
    const api = mockApi();
    renderApp(PATH, 'TALLER');

    const retry = await screen.findByRole('button', { name: 'Reintentar' });
    api.reply('GET /orders?page=1', page([orderSummary]));
    await userEvent.click(retry);

    expect(
      await screen.findByRole('link', { name: 'Orden N.º 41' }),
    ).toBeInTheDocument();
  });
});
