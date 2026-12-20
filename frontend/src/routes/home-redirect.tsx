import { Navigate } from 'react-router';
import { useSession } from '../session/session-context';
import { homePathFor } from './home-path';

export function HomeRedirect() {
  const session = useSession();

  const target = session ? homePathFor(session.role) : '/iniciar-sesion';
  return <Navigate to={target} replace />;
}
