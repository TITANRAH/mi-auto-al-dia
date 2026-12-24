import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { CONNECTION_ERROR } from '../lib/api-client';
import { clearToken, saveToken } from '../lib/token-storage';
import { AppRoutes } from '../routes/app-routes';
import { SessionProvider } from '../session/session-context';

const loginMock = vi.fn<() => Promise<Response>>();
const meMock = vi.fn<() => Promise<Response>>();

const fetchMock = vi.fn<typeof fetch>(async (url) => {
  if (String(url).endsWith('/auth/login')) return loginMock();
  if (String(url).endsWith('/auth/me')) return meMock();
  return new Response('{"status":"ok"}');
});

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status });
}

function loginCalls() {
  return fetchMock.mock.calls.filter(([url]) =>
    String(url).endsWith('/auth/login'),
  );
}

function renderLogin() {
  render(
    <SessionProvider>
      <MemoryRouter initialEntries={['/iniciar-sesion']}>
        <AppRoutes />
      </MemoryRouter>
    </SessionProvider>,
  );
}

async function fillAndSend(email: string, password: string) {
  if (email) await userEvent.type(screen.getByLabelText('Correo'), email);
  if (password) {
    await userEvent.type(screen.getByLabelText('Contraseña'), password);
  }
  await userEvent.click(screen.getByRole('button', { name: 'Ingresar' }));
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test');
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockClear();
    loginMock.mockReset();
    meMock.mockReset();
    clearToken();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it.each([
    ['TALLER', 'Panel del taller'],
    ['CLIENTE', 'Mis vehículos'],
  ])('RF-01: %s entra y llega a "%s"', async (role, heading) => {
    loginMock.mockResolvedValue(
      json(200, { accessToken: 'abc', user: { role } }),
    );
    renderLogin();

    await fillAndSend(' Diego@TCcars.Example ', 'Clave123');

    expect(
      await screen.findByRole('heading', { level: 1, name: heading }),
    ).toBeInTheDocument();
    expect(JSON.parse(String(loginCalls()[0][1]?.body))).toEqual({
      email: 'diego@tccars.example',
      password: 'Clave123',
    });
  });

  it('RF-15: con el formulario vacío muestra los errores y no envía nada', async () => {
    renderLogin();

    await fillAndSend('', '');

    expect(screen.getByLabelText('Correo')).toHaveAccessibleDescription(
      'Ingresa un correo válido',
    );
    expect(screen.getByLabelText('Contraseña')).toHaveAccessibleDescription(
      'Ingresa tu contraseña',
    );
    expect(screen.getByLabelText('Correo')).toHaveFocus();
    expect(loginCalls()).toHaveLength(0);
  });

  it('RF-01: con datos incorrectos muestra el mensaje del servidor', async () => {
    loginMock.mockResolvedValue(
      json(401, { message: 'Correo o contraseña incorrectos' }),
    );
    renderLogin();

    await fillAndSend('diego@tccars.example', 'mala');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Correo o contraseña incorrectos',
    );
  });

  it('RF-15: mientras envía, el botón queda deshabilitado', async () => {
    loginMock.mockReturnValue(new Promise(() => {}));
    renderLogin();

    await fillAndSend('diego@tccars.example', 'Clave123');

    expect(screen.getByRole('button', { name: 'Ingresando…' })).toBeDisabled();
  });

  it('RF-15: si el servidor no responde, avisa y conserva lo escrito', async () => {
    loginMock.mockRejectedValue(new TypeError('Failed to fetch'));
    renderLogin();

    await fillAndSend('diego@tccars.example', 'Clave123');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      CONNECTION_ERROR,
    );
    expect(screen.getByLabelText('Correo')).toHaveValue('diego@tccars.example');
    expect(screen.getByLabelText('Contraseña')).toHaveValue('Clave123');
  });

  it('RF-02: con la sesión vencida muestra el aviso', async () => {
    saveToken('vencido');
    meMock.mockResolvedValue(json(401, { message: 'Tu sesión no es válida' }));
    renderLogin();

    expect(
      await screen.findByText('Tu sesión expiró. Inicia sesión nuevamente.'),
    ).toBeInTheDocument();
  });

  it('RF-01: quien ya tiene sesión va directo a su página', async () => {
    saveToken('abc');
    meMock.mockResolvedValue(json(200, { role: 'CLIENTE' }));
    renderLogin();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mis vehículos' }),
    ).toBeInTheDocument();
  });
});
