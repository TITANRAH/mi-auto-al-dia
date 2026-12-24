import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { apiRequest } from './api-client';

type LinkStatus = 'checking' | 'valid' | 'invalid' | 'unreachable';

export function useAccessLink(type: 'INVITACION' | 'RECUPERACION') {
  const token = useLocation().hash.slice(1);
  const [checked, setChecked] = useState<{
    token: string;
    status: LinkStatus;
  } | null>(null);

  const pending = checked?.token === token ? checked.status : 'checking';
  const status: LinkStatus = token ? pending : 'invalid';

  useEffect(() => {
    if (status !== 'checking') return;
    let active = true;
    apiRequest<{ valid: boolean }>('/auth/links/check', {
      method: 'POST',
      body: { token, type },
      auth: false,
    })
      .then(({ valid }) => {
        if (active) setChecked({ token, status: valid ? 'valid' : 'invalid' });
      })
      .catch(() => {
        if (active) setChecked({ token, status: 'unreachable' });
      });
    return () => {
      active = false;
    };
  }, [status, token, type]);

  const retry = useCallback(() => setChecked(null), []);

  return { token, status, retry };
}
