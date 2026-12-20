import { render, screen } from '@testing-library/react';
import { ServerStatus } from './server-status';

describe('ServerStatus', () => {
  it('RF-09: mientras espera la respuesta muestra "Servidor: comprobando…"', () => {
    render(<ServerStatus check={() => new Promise(() => {})} />);

    expect(screen.getByText('Servidor: comprobando…')).toBeInTheDocument();
  });

  it('RF-09: si el backend responde bien muestra "Servidor: conectado"', async () => {
    render(<ServerStatus check={async () => 'connected'} />);

    expect(await screen.findByText('Servidor: conectado')).toBeInTheDocument();
  });

  it('RF-09: si el backend no responde bien muestra "Servidor: sin conexión"', async () => {
    render(<ServerStatus check={async () => 'disconnected'} />);

    expect(
      await screen.findByText('Servidor: sin conexión'),
    ).toBeInTheDocument();
  });

  it('RF-10: el cambio de estado se anuncia a lectores de pantalla (aria-live)', () => {
    render(<ServerStatus check={() => new Promise(() => {})} />);

    expect(screen.getByText('Servidor: comprobando…')).toHaveAttribute(
      'aria-live',
      'polite',
    );
  });
});
