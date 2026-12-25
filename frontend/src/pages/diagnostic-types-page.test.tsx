import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';

const LIST = 'GET /diagnostic-types';
const STATUS = 'PATCH /diagnostic-types/1/status';
const general = { id: 1, name: 'General', price: 15000, active: true };
const scanner = { id: 2, name: 'Escáner', price: 20000, active: false };
const NONE_ACTIVE =
  'No tienes diagnósticos activos. Necesitas al menos uno para registrar órdenes.';

const names = () =>
  screen
    .getAllByRole('listitem')
    .map((item) => within(item).getByRole('link').textContent);

describe('DiagnosticTypesPage', () => {
  it('RF-09: muestra nombre, precio y estado', async () => {
    mockApi({ [LIST]: { status: 200, body: [general, scanner] } });
    renderApp('/taller/diagnosticos', 'TALLER');

    const [first, second] = await screen.findAllByRole('listitem');

    expect(first).toHaveTextContent('General');
    expect(first).toHaveTextContent('$15.000');
    expect(first).toHaveTextContent('Activo');
    expect(second).toHaveTextContent('Inactivo');
    expect(screen.getByRole('link', { name: 'General' })).toHaveAttribute(
      'href',
      '/taller/diagnosticos/1',
    );
    expect(screen.queryByText(NONE_ACTIVE)).not.toBeInTheDocument();
  });

  it('RF-09: sin diagnósticos invita a crear uno', async () => {
    mockApi({ [LIST]: { status: 200, body: [] } });
    renderApp('/taller/diagnosticos', 'TALLER');

    expect(
      await screen.findByText('Aún no tienes tipos de diagnóstico'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Crear diagnóstico' }),
    ).toHaveAttribute('href', '/taller/diagnosticos/nuevo');
  });

  it('RF-11: desactiva, ordena la lista y vuelve a activar', async () => {
    const wash = { id: 3, name: 'Zeta', price: 0, active: true };
    const api = mockApi({
      [LIST]: { status: 200, body: [general, wash] },
      [STATUS]: { status: 200, body: { ...general, active: false } },
    });
    renderApp('/taller/diagnosticos', 'TALLER');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Desactivar General' }),
    );

    expect(
      await screen.findByText('General quedó inactivo.'),
    ).toBeInTheDocument();
    expect(api.bodyOf(STATUS)).toEqual({ active: false });
    expect(names()).toEqual(['Zeta', 'General']);

    api.reply(STATUS, { status: 200, body: general });
    await userEvent.click(
      screen.getByRole('button', { name: 'Reactivar General' }),
    );

    expect(
      await screen.findByText('General quedó activo.'),
    ).toBeInTheDocument();
    expect(names()).toEqual(['General', 'Zeta']);
  });

  it('RF-11: avisa cuando no queda ninguno activo', async () => {
    mockApi({
      [LIST]: { status: 200, body: [general] },
      [STATUS]: { status: 200, body: { ...general, active: false } },
    });
    renderApp('/taller/diagnosticos', 'TALLER');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Desactivar General' }),
    );

    expect(await screen.findByText(NONE_ACTIVE)).toBeInTheDocument();
  });

  it('RF-13: si falla el cambio, muestra el motivo y no cambia nada', async () => {
    mockApi({ [LIST]: { status: 200, body: [general] } });
    renderApp('/taller/diagnosticos', 'TALLER');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Desactivar General' }),
    );

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos conectar con el servidor. Intenta nuevamente.',
    );
    expect(
      screen.getByRole('button', { name: 'Desactivar General' }),
    ).toBeEnabled();
  });
});
