import {
  ApiError,
  CONNECTION_ERROR,
  apiRequest,
  onSessionExpired,
} from './api-client';
import { clearToken, readToken, saveToken } from './token-storage';

const fetchMock = vi.fn<typeof fetch>();

function respond(status: number, body?: unknown) {
  fetchMock.mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );
}

describe('apiRequest', () => {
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

  it('RF-02: envía el token de la sesión y los datos en JSON', async () => {
    saveToken('abc');
    respond(200, { name: 'Camila' });

    const result = await apiRequest('/auth/me', {
      method: 'PATCH',
      body: { name: 'Camila' },
    });

    expect(result).toEqual({ name: 'Camila' });
    const [url, options] = fetchMock.mock.calls[0];
    expect(url).toBe('http://api.test/api/auth/me');
    expect(options).toMatchObject({
      method: 'PATCH',
      body: '{"name":"Camila"}',
      headers: {
        Authorization: 'Bearer abc',
        'Content-Type': 'application/json',
      },
    });
  });

  it('RF-02: una respuesta 204 no tiene contenido', async () => {
    respond(204);

    await expect(apiRequest('/auth/me/password')).resolves.toBeUndefined();
  });

  it.each([
    ['un mensaje', 'El cliente no existe', 'El cliente no existe'],
    ['varios mensajes', ['Uno', 'Dos'], 'Uno. Dos'],
  ])(
    'RF-15: entrega el error del servidor con %s',
    async (_name, sent, text) => {
      respond(400, { message: sent });

      const error = await apiRequest('/clients').catch((e: unknown) => e);

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ status: 400, message: text });
    },
  );

  it('RF-15: sin respuesta del servidor, avisa que no se pudo conectar', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(apiRequest('/clients')).rejects.toMatchObject({
      status: 0,
      message: CONNECTION_ERROR,
    });
  });

  it('RF-15: si la respuesta no es JSON, muestra el mismo aviso', async () => {
    fetchMock.mockResolvedValue(new Response('<html>', { status: 502 }));

    await expect(apiRequest('/clients')).rejects.toMatchObject({
      status: 502,
      message: CONNECTION_ERROR,
    });
  });

  describe('sesión vencida', () => {
    const expired = vi.fn();
    let unsubscribe: () => void;

    beforeEach(() => {
      expired.mockReset();
      unsubscribe = onSessionExpired(expired);
    });

    afterEach(() => unsubscribe());

    it('RF-02, RF-04: con un 401 borra el token y avisa', async () => {
      saveToken('vencido');
      respond(401, { message: 'Tu sesión no es válida' });

      await expect(apiRequest('/auth/me')).rejects.toMatchObject({
        status: 401,
      });
      expect(readToken()).toBeNull();
      expect(expired).toHaveBeenCalledOnce();
    });

    it('RF-01: una contraseña incorrecta no es una sesión vencida', async () => {
      respond(401, { message: 'Correo o contraseña incorrectos' });

      await expect(
        apiRequest('/auth/login', { method: 'POST', body: {}, auth: false }),
      ).rejects.toThrow('Correo o contraseña incorrectos');
      expect(expired).not.toHaveBeenCalled();
    });

    it('RF-02: un 401 atrasado no cierra una sesión nueva', async () => {
      saveToken('antiguo');
      fetchMock.mockImplementation(async () => {
        saveToken('nuevo');
        return new Response('{"message":"No"}', { status: 401 });
      });

      await expect(apiRequest('/auth/me')).rejects.toThrow();
      expect(readToken()).toBe('nuevo');
      expect(expired).not.toHaveBeenCalled();
    });
  });
});
