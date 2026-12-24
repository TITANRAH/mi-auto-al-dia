import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { readToken, saveToken } from '../lib/token-storage';
import { AppRoutes } from '../routes/app-routes';
import { SessionProvider } from '../session/session-context';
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

describe('Cerrar sesión', () => {
  it('RF-03: sin sesión no aparece el botón', () => {
    renderLayout();

    expect(
      screen.queryByRole('button', { name: 'Cerrar sesión' }),
    ).not.toBeInTheDocument();
  });

  it('RF-03: borra el token y lleva al inicio de sesión', async () => {
    saveToken('abc');
    render(
      <SessionProvider initialSession={{ role: 'TALLER' }}>
        <MemoryRouter initialEntries={['/taller']}>
          <AppRoutes />
        </MemoryRouter>
      </SessionProvider>,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Cerrar sesión' }),
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Iniciar sesión' }),
    ).toBeInTheDocument();
    expect(readToken()).toBeNull();
  });
});
