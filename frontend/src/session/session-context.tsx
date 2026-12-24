import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Button } from '../components/ui/button';
import {
  ApiError,
  CONNECTION_ERROR,
  apiRequest,
  onSessionExpired,
} from '../lib/api-client';
import { clearToken, readToken, saveToken } from '../lib/token-storage';

export type Role = 'TALLER' | 'CLIENTE';

export type Session = { role: Role } | null;

type Auth = {
  sessionExpired: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

type LoginResponse = { accessToken: string; user: { role: Role } };

type State = {
  status: 'loading' | 'ready' | 'unreachable';
  session: Session;
  expired: boolean;
};

const LOADING: State = { status: 'loading', session: null, expired: false };

function ready(session: Session, expired = false): State {
  return { status: 'ready', session, expired };
}

const SessionContext = createContext<Session>(null);
const AuthContext = createContext<Auth | null>(null);

type SessionProviderProps = {
  initialSession?: Session;
  children: ReactNode;
};

export function SessionProvider({
  initialSession,
  children,
}: SessionProviderProps) {
  const [state, setState] = useState<State>(() =>
    initialSession === undefined && readToken()
      ? LOADING
      : ready(initialSession ?? null),
  );

  useEffect(() => onSessionExpired(() => setState(ready(null, true))), []);

  useEffect(() => {
    if (state.status !== 'loading') return;
    let active = true;
    apiRequest<{ role: Role }>('/auth/me')
      .then(({ role }) => {
        if (active) setState(ready({ role }));
      })
      .catch((error: unknown) => {
        const expired = error instanceof ApiError && error.status === 401;
        if (active && !expired) setState({ ...LOADING, status: 'unreachable' });
      });
    return () => {
      active = false;
    };
  }, [state.status]);

  const login = useCallback(async (email: string, password: string) => {
    const { accessToken, user } = await apiRequest<LoginResponse>(
      '/auth/login',
      { method: 'POST', body: { email, password }, auth: false },
    );
    saveToken(accessToken);
    setState(ready({ role: user.role }));
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setState(ready(null));
  }, []);

  const auth = useMemo(
    () => ({ sessionExpired: state.expired, login, logout }),
    [state.expired, login, logout],
  );

  if (state.status === 'loading') {
    return (
      <main className="p-6">
        <p role="status">Cargando…</p>
      </main>
    );
  }

  if (state.status === 'unreachable') {
    return (
      <main className="space-y-4 p-6">
        <p role="alert">{CONNECTION_ERROR}</p>
        <Button onClick={() => setState(LOADING)}>Reintentar</Button>
      </main>
    );
  }

  return (
    <AuthContext value={auth}>
      <SessionContext value={state.session}>{children}</SessionContext>
    </AuthContext>
  );
}

export function useSession(): Session {
  return useContext(SessionContext);
}

export function useAuth(): Auth {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error('useAuth se usa dentro de SessionProvider');
  return auth;
}
