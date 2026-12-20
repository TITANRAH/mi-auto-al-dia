import { render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { SessionProvider, type Session } from '../session/session-context';
import { AppRoutes } from './app-routes';

function CurrentPath() {
  return <p data-testid="path">{useLocation().pathname}</p>;
}

function renderAt(path: string, session: Session) {
  render(
    <SessionProvider initialSession={session}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
        <CurrentPath />
      </MemoryRouter>
    </SessionProvider>,
  );
}

const TALLER: Session = { role: 'TALLER' };
const CLIENTE: Session = { role: 'CLIENTE' };

const cases = [
  {
    rf: 'RF-02',
    abre: '/iniciar-sesion',
    quien: 'sin sesión',
    session: null,
    ve: 'Iniciar sesión',
    queda: '/iniciar-sesion',
  },
  {
    rf: 'RF-03',
    abre: '/taller',
    quien: 'TALLER',
    session: TALLER,
    ve: 'Panel del taller',
    queda: '/taller',
  },
  {
    rf: 'RF-04',
    abre: '/cliente',
    quien: 'CLIENTE',
    session: CLIENTE,
    ve: 'Mis vehículos',
    queda: '/cliente',
  },
  {
    rf: 'RF-05',
    abre: '/taller',
    quien: 'sin sesión',
    session: null,
    ve: 'Iniciar sesión',
    queda: '/iniciar-sesion',
  },
  {
    rf: 'RF-05',
    abre: '/cliente',
    quien: 'sin sesión',
    session: null,
    ve: 'Iniciar sesión',
    queda: '/iniciar-sesion',
  },
  {
    rf: 'RF-06',
    abre: '/cliente',
    quien: 'TALLER',
    session: TALLER,
    ve: 'Panel del taller',
    queda: '/taller',
  },
  {
    rf: 'RF-06',
    abre: '/taller',
    quien: 'CLIENTE',
    session: CLIENTE,
    ve: 'Mis vehículos',
    queda: '/cliente',
  },
  {
    rf: 'RF-07',
    abre: '/',
    quien: 'sin sesión',
    session: null,
    ve: 'Iniciar sesión',
    queda: '/iniciar-sesion',
  },
  {
    rf: 'RF-07',
    abre: '/',
    quien: 'TALLER',
    session: TALLER,
    ve: 'Panel del taller',
    queda: '/taller',
  },
  {
    rf: 'RF-07',
    abre: '/',
    quien: 'CLIENTE',
    session: CLIENTE,
    ve: 'Mis vehículos',
    queda: '/cliente',
  },
  {
    rf: 'RF-08',
    abre: '/no-existe',
    quien: 'sin sesión',
    session: null,
    ve: 'Página no encontrada',
    queda: '/no-existe',
  },
];

describe('Rutas por perfil', () => {
  it.each(cases)(
    '$rf: $quien abre $abre → ve "$ve" en $queda',
    ({ abre, session, ve, queda }) => {
      renderAt(abre, session);

      expect(
        screen.getByRole('heading', { level: 1, name: ve }),
      ).toBeInTheDocument();
      expect(screen.getByTestId('path')).toHaveTextContent(queda);
    },
  );
});
