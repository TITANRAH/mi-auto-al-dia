import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { mockApi, renderApp } from '../test/render-app';
import { order } from '../test/workshop-data';
import { OrderReceipt } from './order-receipt';

const valueOf = (term: string) =>
  screen.getByRole('rowheader', { name: term, hidden: true })
    .nextElementSibling;

describe('OrderReceipt', () => {
  it('RF-09: contiene los datos del taller, la orden, el cliente y el vehículo', () => {
    render(
      <OrderReceipt
        order={{
          ...order,
          client: { ...order.client, phone: '+56987654321' },
          receptionNotes: 'Rayón en la puerta',
        }}
      />,
    );

    expect(screen.getByText('TCcars')).toBeInTheDocument();
    expect(screen.getByText('RUT 76.123.456-0')).toBeInTheDocument();
    expect(screen.getByText('Av. La Florida 1234')).toBeInTheDocument();
    expect(screen.getByText('Teléfono +56912345678')).toBeInTheDocument();
    expect(screen.getByText('Orden de trabajo N.º 41')).toBeInTheDocument();
    expect(valueOf('Fecha de ingreso')).toHaveTextContent('28-12-2026, 15:30');
    expect(valueOf('Cliente')).toHaveTextContent('Camila Soto');
    expect(valueOf('Teléfono del cliente')).toHaveTextContent('+56987654321');
    expect(valueOf('Patente')).toHaveTextContent('KXTR21');
    expect(valueOf('Vehículo')).toHaveTextContent('Toyota Yaris 2018');
    expect(valueOf('Color')).toHaveTextContent('Rojo');
    expect(valueOf('Kilometraje')).toHaveTextContent('85.000 km');
    expect(valueOf('Diagnóstico')).toHaveTextContent(
      'Diagnóstico general: $15.000',
    );
    expect(valueOf('Problema informado')).toHaveTextContent('Ruido al frenar');
    expect(valueOf('Estado de recepción')).toHaveTextContent(
      'Rayón en la puerta',
    );
    expect(screen.getByText('Firma del cliente')).toBeInTheDocument();
    expect(screen.getByText('Firma del taller')).toBeInTheDocument();
  });

  it('RF-09: indica los datos que faltan', () => {
    render(
      <OrderReceipt
        order={{ ...order, vehicle: { ...order.vehicle, color: null } }}
      />,
    );

    expect(valueOf('Teléfono del cliente')).toHaveTextContent('No informado');
    expect(valueOf('Color')).toHaveTextContent('No informado');
    expect(valueOf('Estado de recepción')).toHaveTextContent(
      'Sin observaciones',
    );
  });

  it('RF-09: el botón "Imprimir" abre la ventana de impresión', async () => {
    const print = vi.fn();
    vi.stubGlobal('print', print);
    mockApi({ 'GET /orders/41': { status: 200, body: order } });
    renderApp('/taller/ordenes/41', 'TALLER');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Imprimir' }),
    );

    expect(print).toHaveBeenCalledOnce();
  });

  it('RF-09: el menú, el pie y los botones no salen en el papel', async () => {
    mockApi({ 'GET /orders/41': { status: 200, body: order } });
    renderApp('/taller/ordenes/41', 'TALLER');

    const button = await screen.findByRole('button', { name: 'Imprimir' });

    expect(button.closest('.print\\:hidden')).not.toBeNull();
    expect(screen.getByRole('banner')).toHaveClass('print:hidden');
    expect(screen.getByRole('contentinfo')).toHaveClass('print:hidden');
    expect(
      screen.getByText('Firma del cliente').closest('.print\\:block'),
    ).toHaveClass('hidden');
  });
});
