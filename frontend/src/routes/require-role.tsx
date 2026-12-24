import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { useSession, type Role } from '../session/session-context';
import { homePathFor } from './home-path';

type RequireRoleProps = {
  role?: Role;
  children: ReactNode;
};

export function RequireRole({ role, children }: RequireRoleProps) {
  const session = useSession();

  if (!session) return <Navigate to="/iniciar-sesion" replace />;

  if (role && session.role !== role) {
    return <Navigate to={homePathFor(session.role)} replace />;
  }

  return <>{children}</>;
}
