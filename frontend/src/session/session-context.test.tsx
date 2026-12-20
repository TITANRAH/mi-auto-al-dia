import { render, screen } from '@testing-library/react';
import { SessionProvider, useSession } from './session-context';

function ShowSession() {
  const session = useSession();
  return <p>{session ? session.role : 'sin sesión'}</p>;
}

describe('SessionContext', () => {
  it('RF-05: sin sesión inicial, useSession devuelve null', () => {
    render(
      <SessionProvider>
        <ShowSession />
      </SessionProvider>,
    );
    expect(screen.getByText('sin sesión')).toBeInTheDocument();
  });

  it('RF-06: con una sesión simulada, useSession la devuelve', () => {
    render(
      <SessionProvider initialSession={{ role: 'TALLER' }}>
        <ShowSession />
      </SessionProvider>,
    );
    expect(screen.getByText('TALLER')).toBeInTheDocument();
  });
});
