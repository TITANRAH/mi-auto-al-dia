import { createContext, useContext, type ReactNode } from 'react';

export type Role = 'TALLER' | 'CLIENTE';

export type Session = { role: Role } | null;

const SessionContext = createContext<Session>(null);

type SessionProviderProps = {
  initialSession?: Session;
  children: ReactNode;
};

export function SessionProvider({
  initialSession = null,
  children,
}: SessionProviderProps) {
  return <SessionContext value={initialSession}>{children}</SessionContext>;
}

export function useSession(): Session {
  return useContext(SessionContext);
}
