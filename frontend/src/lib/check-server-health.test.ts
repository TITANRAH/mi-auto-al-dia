import { checkServerHealth } from './check-server-health';

const API_URL = 'http://api.test';

function fakeFetch(status: number, body: unknown) {
  return vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify(body), { status }),
  );
}

describe('checkServerHealth', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('RF-09: 200 con { status: "ok" } → connected, y pregunta a /api/health', async () => {
    const fetchFn = fakeFetch(200, { status: 'ok' });

    const result = await checkServerHealth(API_URL, { fetchFn });

    expect(result).toBe('connected');
    expect(fetchFn.mock.calls[0][0]).toBe('http://api.test/api/health');
  });

  it('RF-09: error de red → disconnected', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => {
      throw new TypeError('Failed to fetch');
    });

    expect(await checkServerHealth(API_URL, { fetchFn })).toBe('disconnected');
  });

  it('RF-09: código 500 → disconnected', async () => {
    const fetchFn = fakeFetch(500, { status: 'ok' });

    expect(await checkServerHealth(API_URL, { fetchFn })).toBe('disconnected');
  });

  it('RF-09: 200 con otra respuesta → disconnected', async () => {
    const fetchFn = fakeFetch(200, { status: 'down' });

    expect(await checkServerHealth(API_URL, { fetchFn })).toBe('disconnected');
  });

  it('RF-09: sin dirección del backend → disconnected, sin hacer la petición', async () => {
    const fetchFn = fakeFetch(200, { status: 'ok' });

    expect(await checkServerHealth(undefined, { fetchFn })).toBe(
      'disconnected',
    );
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('RF-09: sin respuesta en 10 segundos → disconnected', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn<typeof fetch>(
      (_input, init) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    );

    const pending = checkServerHealth(API_URL, { fetchFn });
    await vi.advanceTimersByTimeAsync(10_000);

    expect(await pending).toBe('disconnected');
  });
});
