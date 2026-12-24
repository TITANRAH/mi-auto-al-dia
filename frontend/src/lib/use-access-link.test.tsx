import { act, renderHook, waitFor } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router';
import { mockApi } from '../test/render-app';
import { useAccessLink } from './use-access-link';

const CHECK = 'POST /auth/links/check';

describe('useAccessLink', () => {
  it('RF-06: si se abre otro enlace en la misma pestaña, lo revisa de nuevo', async () => {
    const api = mockApi({ [CHECK]: { status: 200, body: { valid: false } } });
    const { result } = renderHook(
      () => ({ link: useAccessLink('RECUPERACION'), navigate: useNavigate() }),
      {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={['/nueva-contrasena#antiguo']}>
            {children}
          </MemoryRouter>
        ),
      },
    );
    await waitFor(() => expect(result.current.link.status).toBe('invalid'));

    api.reply(CHECK, { status: 200, body: { valid: true } });
    await act(async () => {
      await result.current.navigate('/nueva-contrasena#nuevo');
    });

    await waitFor(() => expect(result.current.link.status).toBe('valid'));
    expect(result.current.link.token).toBe('nuevo');
  });
});
