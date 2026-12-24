import { render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { clearToken, saveToken } from '../lib/token-storage';
import { AppRoutes } from '../routes/app-routes';
import { SessionProvider, type Role } from '../session/session-context';

type Reply = { status: number; body?: unknown };

const NO_CONNECTION: Reply = { status: 0 };

export function mockApi(initial: Record<string, Reply> = {}) {
  const replies = { ...initial };
  const calls: { route: string; body: unknown }[] = [];

  vi.stubEnv('VITE_API_URL', 'http://servidor.test');
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    const route = `${options?.method ?? 'GET'} ${url.split('/api')[1]}`;
    if (route === 'GET /health') return new Response('{"status":"ok"}');

    calls.push({
      route,
      body: options?.body ? JSON.parse(String(options.body)) : undefined,
    });
    const reply = replies[route] ?? NO_CONNECTION;
    if (reply.status === 0) throw new TypeError('Failed to fetch');
    return new Response(
      reply.body === undefined ? null : JSON.stringify(reply.body),
      { status: reply.status },
    );
  });

  return {
    calls,
    reply: (route: string, reply: Reply) => {
      replies[route] = reply;
    },
    bodyOf: (route: string) => calls.find((call) => call.route === route)?.body,
  };
}

function CurrentPath() {
  const { pathname, search } = useLocation();
  return <p data-testid="path">{pathname + search}</p>;
}

export function renderApp(path: string, role?: Role) {
  if (role) saveToken('abc');
  else clearToken();

  render(
    <SessionProvider initialSession={role ? { role } : null}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
        <CurrentPath />
      </MemoryRouter>
    </SessionProvider>,
  );
}
