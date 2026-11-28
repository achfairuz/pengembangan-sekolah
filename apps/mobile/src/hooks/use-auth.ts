import { useMemo, useRef, useSyncExternalStore } from 'react';
import { resolveViewerScope, type AuthState, type ProfileWithClass, type ViewerScope } from '@sekolah/shared';
import { authStore } from '@/lib/api';

export function useAuth(): AuthState {
  return useSyncExternalStore(authStore.subscribe, authStore.getState);
}

/**
 * Profil untuk layar yang dilindungi login. Profil terakhir disimpan agar layar
 * tidak error selama transisi logout (sebelum layar di-unmount navigator).
 */
export function useProfile(): ProfileWithClass {
  const { profile } = useAuth();
  const lastProfile = useRef(profile);
  if (profile) lastProfile.current = profile;
  if (!lastProfile.current) throw new Error('useProfile harus dipakai di layar yang sudah login.');
  return lastProfile.current;
}

export function useViewerScope(): ViewerScope {
  const state = useAuth();
  return useMemo(() => resolveViewerScope(state), [state]);
}
