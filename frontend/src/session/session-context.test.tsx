import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { apiRequest, CONNECTION_ERROR } from '../lib/api-client';
import { clearToken, readToken, saveToken } from '../lib/token-storage';
import { SessionProvider, useAuth, useSession } from './session-context';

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

function AuthPanel() {
  const session = useSession();
  const { sessionExpired, login, logout } = useAuth();
  return (
    <>
      <p>{session ? session.role : 'sin sesión'}</p>
      <p>{sessionExpired ? 'expiró' : 'no expiró'}</p>
      <button onClick={() => login('a@prueba.example', 'clave')}>Entrar</button>
      <button onClick={logout}>Salir</button>
      <button onClick={() => apiRequest('/clients').catch(() => {})}>
        Pedir
      </button>
    </>
  );
}

describe('SessionProvider con el servidor', () => {
  const fetchMock = vi.fn<typeof fetch>();

  function respond(status: number, body: unknown) {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify(body), { status }),
    );
  }

  function renderPanel() {
    render(
      <SessionProvider>
        <AuthPanel />
      </SessionProvider>,
    );
  }

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test');
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
    clearToken();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('RF-02: al recargar con un token guardado, sigue dentro', async () => {
    saveToken('abc');
    respond(200, { role: 'CLIENTE' });
    renderPanel();

    expect(screen.getByText('Cargando…')).toBeInTheDocument();
    expect(await screen.findByText('CLIENTE')).toBeInTheDocument();
    expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/api/auth/me');
  });

  it('RF-02: si el token ya venció, queda sin sesión y con el aviso', async () => {
    saveToken('vencido');
    respond(401, { message: 'Tu sesión no es válida' });
    renderPanel();

    expect(await screen.findByText('expiró')).toBeInTheDocument();
    expect(screen.getByText('sin sesión')).toBeInTheDocument();
    expect(readToken()).toBeNull();
  });

  it('RF-15: si el servidor no responde, conserva el token y permite reintentar', async () => {
    saveToken('abc');
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    respond(200, { role: 'TALLER' });
    renderPanel();

    expect(await screen.findByText(CONNECTION_ERROR)).toBeInTheDocument();
    expect(readToken()).toBe('abc');
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(await screen.findByText('TALLER')).toBeInTheDocument();
  });

  it('RF-01, RF-03: iniciar sesión guarda el token y cerrarla lo borra', async () => {
    respond(200, { accessToken: 'nuevo', user: { role: 'TALLER' } });
    renderPanel();

    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }));
    expect(await screen.findByText('TALLER')).toBeInTheDocument();
    expect(readToken()).toBe('nuevo');

    await userEvent.click(screen.getByRole('button', { name: 'Salir' }));
    expect(screen.getByText('sin sesión')).toBeInTheDocument();
    expect(screen.getByText('no expiró')).toBeInTheDocument();
    expect(readToken()).toBeNull();
  });

  it('RF-02, RF-04: si una petición responde 401, la sesión se cierra con el aviso', async () => {
    saveToken('abc');
    respond(200, { role: 'TALLER' });
    respond(401, { message: 'Tu sesión no es válida' });
    renderPanel();
    await screen.findByText('TALLER');

    await userEvent.click(screen.getByRole('button', { name: 'Pedir' }));

    expect(await screen.findByText('expiró')).toBeInTheDocument();
    expect(screen.getByText('sin sesión')).toBeInTheDocument();
  });
});
