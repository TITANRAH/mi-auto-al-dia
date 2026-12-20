import type { Role } from '../session/session-context';

export function homePathFor(role: Role): '/taller' | '/cliente' {
  return role === 'TALLER' ? '/taller' : '/cliente';
}
