import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';
import { order } from '../test/workshop-data';

const PATH = '/taller/ordenes/41';
const GET = 'GET /orders/41';
const SAVE = 'PATCH /orders/41';
const loaded = { [GET]: { status: 200, body: order } };

const valueOf = (term: string) =>
  screen.getByText(term, { selector: 'dt' }).nextElementSibling;

const click = (name: string) =>
  userEvent.click(screen.getByRole('button', { name }));

async function openCorrection() {
  await screen.findByRole('heading', { level: 1, name: 'Orden N.º 41' });
  await click('Corregir orden');
}

describe('OrderDetailPage', () => {
  it('RF-06: muestra todos los datos, con la fecha en hora de Chile', async () => {
    mockApi(loaded);
    renderApp(PATH, 'TALLER');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Orden N.º 41' }),
    ).toBeInTheDocument();
    expect(valueOf('Estado')).toHaveTextContent('Recibido');
    expect(valueOf('Ingreso')).toHaveTextContent('28-12-2026, 15:30');
    expect(valueOf('Cliente')).toHaveTextContent('Camila Soto');
    expect(valueOf('Vehículo')).toHaveTextContent(
      'KXTR21, Toyota Yaris 2018, Rojo',
    );
    expect(valueOf('Kilometraje')).toHaveTextContent('85.000 km');
    expect(valueOf('Diagnóstico')).toHaveTextContent(
      'Diagnóstico general: $15.000',
    );
    expect(valueOf('Problema informado')).toHaveTextContent('Ruido al frenar');
    expect(valueOf('Estado de recepción')).toHaveTextContent(
      'Sin observaciones',
    );
    expect(
      screen.getByRole('link', { name: 'Volver al vehículo' }),
    ).toHaveAttribute('href', '/taller/vehiculos/3');
  });

  it('RF-07: corrige los datos y muestra el aviso', async () => {
    const saved = {
      ...order,
      mileage: 86000,
      receptionNotes: 'Rayón en la puerta',
    };
    const api = mockApi({ ...loaded, [SAVE]: { status: 200, body: saved } });
    renderApp(PATH, 'TALLER');
    await openCorrection();

    const mileage = screen.getByLabelText('Kilometraje');
    expect(mileage).toHaveValue('85000');
    expect(mileage).toHaveFocus();
    await userEvent.clear(mileage);
    await userEvent.type(mileage, '86000');
    await userEvent.type(
      screen.getByLabelText('Estado de recepción (opcional)'),
      'Rayón en la puerta',
    );
    await click('Guardar cambios');

    expect(await screen.findByText('Datos guardados.')).toBeInTheDocument();
    expect(valueOf('Kilometraje')).toHaveTextContent('86.000 km');
    expect(valueOf('Estado de recepción')).toHaveTextContent(
      'Rayón en la puerta',
    );
    expect(api.bodyOf(SAVE)).toEqual({
      mileage: 86000,
      reportedProblem: 'Ruido al frenar',
      receptionNotes: 'Rayón en la puerta',
    });
  });

  it('RF-07: al cancelar no guarda y muestra los datos originales', async () => {
    const api = mockApi(loaded);
    renderApp(PATH, 'TALLER');
    await openCorrection();

    await userEvent.type(screen.getByLabelText('Kilometraje'), '9');
    await click('Cancelar');

    expect(valueOf('Kilometraje')).toHaveTextContent('85.000 km');
    expect(api.bodyOf(SAVE)).toBeUndefined();
  });

  it('RF-07: en otro estado no aparece la opción de corregir', async () => {
    const inRepair = { ...order, status: { id: 5, name: 'En reparación' } };
    mockApi({ [GET]: { status: 200, body: inRepair } });
    renderApp(PATH, 'TALLER');

    expect(await screen.findByText('En reparación')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Corregir orden' }),
    ).not.toBeInTheDocument();
  });

  it('RF-07, RF-11: si el servidor rechaza, muestra el motivo y conserva lo escrito', async () => {
    const message = 'Solo se puede corregir una orden en estado Recibido';
    mockApi({ ...loaded, [SAVE]: { status: 409, body: { message } } });
    renderApp(PATH, 'TALLER');
    await openCorrection();

    const problem = screen.getByLabelText('Problema informado');
    await userEvent.type(problem, ' en frío');
    await click('Guardar cambios');

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(problem).toHaveValue('Ruido al frenar en frío');
  });

  it('RF-02, RF-11: con datos inválidos muestra el error y no envía', async () => {
    const api = mockApi(loaded);
    renderApp(PATH, 'TALLER');
    await openCorrection();

    await userEvent.clear(screen.getByLabelText('Problema informado'));
    await click('Guardar cambios');

    expect(screen.getByLabelText('Problema informado')).toBeInvalid();
    expect(api.bodyOf(SAVE)).toBeUndefined();
  });

  it('RF-06: una orden de otro taller no existe', async () => {
    mockApi({
      [GET]: { status: 404, body: { message: 'La orden no existe' } },
    });
    renderApp(PATH, 'TALLER');

    expect(await screen.findByText('La orden no existe')).toBeInTheDocument();
  });
});
