import { useLocation } from 'react-router';

export function useNotice(): string | undefined {
  const state = useLocation().state as { notice?: string } | null;
  return state?.notice;
}
