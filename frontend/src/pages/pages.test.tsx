import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { ClientVehiclesPage } from './client-vehicles-page';
import { LoginPage } from './login-page';
import { NotFoundPage } from './not-found-page';
import { WorkshopDashboardPage } from './workshop-dashboard-page';

describe('Páginas', () => {
  it('RF-02: inicio de sesión muestra el título y el aviso, sin formulario', () => {
    render(<LoginPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('El inicio de sesión estará disponible próximamente.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('RF-03: el panel del taller muestra su título y su mensaje', () => {
    render(<WorkshopDashboardPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Panel del taller' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Aquí verás las órdenes activas'),
    ).toBeInTheDocument();
  });

  it('RF-04: mis vehículos muestra su título y su mensaje', () => {
    render(<ClientVehiclesPage />);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Mis vehículos' }),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Aquí verás tus vehículos y sus órdenes'),
    ).toBeInTheDocument();
  });

  it('RF-08: la página no encontrada tiene título y un enlace al inicio', () => {
    render(
      <MemoryRouter>
        <NotFoundPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Página no encontrada' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Volver al inicio' }),
    ).toHaveAttribute('href', '/');
  });
});
