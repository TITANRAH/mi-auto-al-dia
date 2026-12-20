import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import App from './App';

describe('App', () => {
  it('RF-07: al abrir "/" sin sesión se ve el inicio de sesión y el estado del servidor', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Servidor: comprobando…')).toBeInTheDocument();
  });
});
