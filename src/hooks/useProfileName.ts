import { useOptionalAuth } from '@/context/AuthContext';

/**
 * The signed-in person's first name for Home's greeting and avatar. Without
 * an account ("Maybe later") there is no name: Home shows the logo mark and
 * "Welcome back".
 */
export function useProfileName(): string | null {
  return useOptionalAuth()?.firstName ?? null;
}
