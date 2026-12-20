import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { AppLayout } from './app-layout';

function renderLayout() {
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<p>Contenido de la página</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('AppLayout', () => {
  it('RF-01: tiene encabezado, contenido principal y pie de página', async () => {
    renderLayout();

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toHaveTextContent(
      'Contenido de la página',
    );
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(
      await screen.findByText('Servidor: sin conexión'),
    ).toBeInTheDocument();
  });

  it('RF-01: el encabezado muestra el nombre del sistema como enlace al inicio', () => {
    renderLayout();

    expect(screen.getByRole('link', { name: 'MiAuto al Día' })).toHaveAttribute(
      'href',
      '/',
    );
  });

  it('RF-10: con la tecla Tab se llega al enlace del encabezado', async () => {
    renderLayout();

    await userEvent.tab();

    expect(screen.getByRole('link', { name: 'MiAuto al Día' })).toHaveFocus();
  });
});
