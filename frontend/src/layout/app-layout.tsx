import { Link, Outlet, useNavigate } from 'react-router';
import { ServerStatus } from '../components/server-status';
import { TextLink } from '../components/text-link';
import { Button } from '../components/ui/button';
import { useAuth, useSession, type Role } from '../session/session-context';

function SessionMenu({ role }: { role: Role }) {
  const { logout } = useAuth();
  const navigate = useNavigate();

  function closeSession() {
    logout();
    void navigate('/iniciar-sesion');
  }

  return (
    <nav aria-label="Tu cuenta" className="flex flex-wrap items-center gap-4">
      {role === 'TALLER' && (
        <>
          <TextLink to="/taller/clientes">Clientes</TextLink>
          <TextLink to="/taller/vehiculos">Vehículos</TextLink>
          <TextLink to="/taller/diagnosticos">Diagnósticos</TextLink>
        </>
      )}
      <TextLink to="/perfil">Mi perfil</TextLink>
      <Button variant="outline" onClick={closeSession}>
        Cerrar sesión
      </Button>
    </nav>
  );
}

export function AppLayout() {
  const session = useSession();

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground print:block print:min-h-0">
      <header className="border-b print:hidden">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link
            to="/"
            className="rounded-sm text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            MiAuto al Día
          </Link>
          {session && <SessionMenu role={session.role} />}
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 print:max-w-none print:p-0">
        <Outlet />
      </main>

      <footer className="border-t print:hidden">
        <div className="mx-auto max-w-5xl px-4 py-3">
          <ServerStatus />
        </div>
      </footer>
    </div>
  );
}
