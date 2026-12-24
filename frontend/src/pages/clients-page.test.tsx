import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';

const ana = {
  id: 7,
  name: 'Ana Díaz',
  email: 'ana@prueba.example',
  phone: '+56912345678',
  status: 'INVITADO',
};

const list = (items: unknown[], total: number, page = 1) => ({
  status: 200,
  body: { items, total, page, pageSize: 20 },
});

const FIRST = 'GET /clients?search=&page=1';

describe('ClientsPage', () => {
  it('RF-04: un cliente no entra a la lista del taller', () => {
    mockApi();
    renderApp('/taller/clientes', 'CLIENTE');

    expect(screen.getByTestId('path')).toHaveTextContent(/^\/cliente$/);
  });

  it('RF-11: muestra los datos de cada cliente y enlaza a su ficha', async () => {
    mockApi({ [FIRST]: list([ana], 1) });
    renderApp('/taller', 'TALLER');
    await userEvent.click(screen.getByRole('link', { name: 'Clientes' }));

    const item = await screen.findByRole('listitem');
    expect(item).toHaveTextContent(ana.email);
    expect(item).toHaveTextContent(ana.phone);
    expect(item).toHaveTextContent('Invitado');
    expect(
      within(item).getByRole('link', { name: 'Ana Díaz' }),
    ).toHaveAttribute('href', '/taller/clientes/7');
  });

  it('RF-11: sin clientes, invita a registrar el primero', async () => {
    mockApi({ [FIRST]: list([], 0) });
    renderApp('/taller/clientes', 'TALLER');

    expect(
      await screen.findByText('Aún no tienes clientes registrados'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Registrar cliente' }),
    ).toHaveAttribute('href', '/taller/clientes/nuevo');
  });

  it('RF-11: busca por texto y avisa si no hay coincidencias', async () => {
    mockApi({
      [FIRST]: list([ana], 1),
      'GET /clients?search=zo%C3%A9&page=1': list([], 0),
    });
    renderApp('/taller/clientes', 'TALLER');

    await userEvent.type(
      await screen.findByLabelText('Buscar por nombre o correo'),
      'zoé',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));

    expect(
      await screen.findByText('No encontramos clientes con esa búsqueda'),
    ).toBeInTheDocument();
  });

  it('RF-11: cambia de página de a 20', async () => {
    mockApi({
      [FIRST]: list([ana], 21),
      'GET /clients?search=&page=2': list([{ ...ana, name: 'Zoe' }], 21, 2),
    });
    renderApp('/taller/clientes', 'TALLER');

    expect(await screen.findByText('Página 1 de 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Anterior' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    expect(
      await screen.findByRole('link', { name: 'Zoe' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Página 2 de 2')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
  });

  it('RF-15: si el servidor no responde, permite reintentar', async () => {
    const api = mockApi();
    renderApp('/taller/clientes', 'TALLER');
    const retry = await screen.findByRole('button', { name: 'Reintentar' });

    api.reply(FIRST, list([ana], 1));
    await userEvent.click(retry);

    expect(
      await screen.findByRole('link', { name: 'Ana Díaz' }),
    ).toBeInTheDocument();
  });
});
