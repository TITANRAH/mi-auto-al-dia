import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';
import { vehicle } from '../test/workshop-data';

const PATH = '/taller/vehiculos';
const page = (items: unknown[], total = items.length, number = 1) => ({
  status: 200,
  body: { items, total, page: number, pageSize: 20 },
});

describe('VehiclesPage', () => {
  it('RF-06: muestra los datos y enlaza al vehículo', async () => {
    mockApi({ 'GET /vehicles?search=&page=1': page([vehicle]) });
    renderApp(PATH, 'TALLER');

    const item = await screen.findByRole('listitem');

    expect(item).toHaveTextContent('Toyota Yaris');
    expect(item).toHaveTextContent('2018');
    expect(item).toHaveTextContent('Rojo');
    expect(item).toHaveTextContent('Camila Soto');
    expect(screen.getByRole('link', { name: 'KXTR21' })).toHaveAttribute(
      'href',
      '/taller/vehiculos/3',
    );
  });

  it('RF-06: busca y avisa si no hay coincidencias', async () => {
    mockApi({
      'GET /vehicles?search=&page=1': page([vehicle]),
      'GET /vehicles?search=zz&page=1': page([]),
    });
    renderApp(PATH, 'TALLER');

    await userEvent.type(
      await screen.findByLabelText('Buscar por patente o cliente'),
      'zz{Enter}',
    );

    expect(
      await screen.findByText('No encontramos vehículos con esa búsqueda'),
    ).toBeInTheDocument();
  });

  it('RF-06: cambia de página', async () => {
    mockApi({
      'GET /vehicles?search=&page=1': page([vehicle], 21),
      'GET /vehicles?search=&page=2': page([vehicle], 21, 2),
    });
    renderApp(PATH, 'TALLER');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Siguiente' }),
    );

    expect(await screen.findByText('Página 2 de 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('RF-06: sin vehículos explica cómo registrarlos', async () => {
    mockApi({ 'GET /vehicles?search=&page=1': page([]) });
    renderApp(PATH, 'TALLER');

    expect(
      await screen.findByText(
        'Aún no tienes vehículos registrados. Regístralos desde la ficha de un cliente.',
      ),
    ).toBeInTheDocument();
  });

  it('RF-06: el menú del taller enlaza a vehículos y diagnósticos', () => {
    mockApi();
    renderApp('/taller', 'TALLER');

    expect(screen.getByRole('link', { name: 'Vehículos' })).toHaveAttribute(
      'href',
      PATH,
    );
    expect(screen.getByRole('link', { name: 'Diagnósticos' })).toHaveAttribute(
      'href',
      '/taller/diagnosticos',
    );
  });
});
