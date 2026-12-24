import { clearToken, readToken } from './token-storage';

export const CONNECTION_ERROR =
  'No pudimos conectar con el servidor. Intenta nuevamente.';

const TIMEOUT_MS = 20_000;

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT';
  body?: unknown;
  auth?: boolean;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const expiredListeners = new Set<() => void>();

export function onSessionExpired(listener: () => void): () => void {
  expiredListeners.add(listener);
  return () => {
    expiredListeners.delete(listener);
  };
}

export async function apiRequest<T = void>(
  path: string,
  { method = 'GET', body, auth = true }: RequestOptions = {},
): Promise<T> {
  const token = auth ? readToken() : null;
  const response = await send(path, method, body, token);

  if (response.ok) {
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  const error = new ApiError(response.status, await readMessage(response));
  if (auth && response.status === 401 && readToken() === token) {
    clearToken();
    expiredListeners.forEach((listener) => listener());
  }
  throw error;
}

export function errorMessage(error: unknown): string {
  return error instanceof ApiError ? error.message : CONNECTION_ERROR;
}

async function send(
  path: string,
  method: string,
  body: unknown,
  token: string | null,
): Promise<Response> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  try {
    return await fetch(`${import.meta.env.VITE_API_URL}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0, CONNECTION_ERROR);
  }
}

async function readMessage(response: Response): Promise<string> {
  try {
    const { message } = (await response.json()) as {
      message?: string | string[];
    };
    if (Array.isArray(message)) return message.join('. ');
    return message ?? CONNECTION_ERROR;
  } catch {
    return CONNECTION_ERROR;
  }
}
