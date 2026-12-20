import { useEffect, useState } from 'react';
import {
  checkServerHealth,
  type ServerStatus as Status,
} from '../lib/check-server-health';

const LABELS: Record<Status, string> = {
  checking: 'Servidor: comprobando…',
  connected: 'Servidor: conectado',
  disconnected: 'Servidor: sin conexión',
};

const checkRealServer = () => checkServerHealth(import.meta.env.VITE_API_URL);

type ServerStatusProps = {
  check?: () => Promise<'connected' | 'disconnected'>;
};

export function ServerStatus({ check = checkRealServer }: ServerStatusProps) {
  const [status, setStatus] = useState<Status>('checking');

  useEffect(() => {
    let active = true;
    check().then((result) => {
      if (active) setStatus(result);
    });
    return () => {
      active = false;
    };
  }, [check]);

  return (
    <p aria-live="polite" className="text-sm text-muted-foreground">
      {LABELS[status]}
    </p>
  );
}
