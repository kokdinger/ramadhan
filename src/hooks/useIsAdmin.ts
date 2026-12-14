import { useSubscription } from './useSubscription';

/** null = sedang dicek. */
export function useIsAdmin(): boolean | null {
  const s = useSubscription();
  return s.loading ? null : s.isAdmin;
}
