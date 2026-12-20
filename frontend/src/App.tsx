import { AppRoutes } from './routes/app-routes';
import { SessionProvider } from './session/session-context';

export default function App() {
  return (
    <SessionProvider>
      <AppRoutes />
    </SessionProvider>
  );
}
