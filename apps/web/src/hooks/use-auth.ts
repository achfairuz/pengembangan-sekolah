'use client';

import { useMemo, useRef, useSyncExternalStore } from 'react';
import {
  INITIAL_AUTH_STATE,
  resolveViewerScope,
  type AuthState,
  type ProfileWithClass,
  type SignInInput,
  type ViewerScope,
} from '@sekolah/shared';
import { getAuthStore } from '@/lib/api';

const subscribe = (listener: () => void) => getAuthStore().subscribe(listener);
const getSnapshot = () => getAuthStore().getState();
const getServerSnapshot = () => INITIAL_AUTH_STATE;

/** Aksi auth stabil (tidak berubah antar render). */
export const authActions = {
  signIn: (input: SignInInput) => getAuthStore().signIn(input),
  signOut: () => getAuthStore().signOut(),
  refreshProfile: () => getAuthStore().refreshProfile(),
  setActiveStudent: (studentId: string) => getAuthStore().setActiveStudent(studentId),
};

export function useAuth(): AuthState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

/**
 * Profil untuk halaman di dalam AppShell. Profil terakhir disimpan agar komponen
 * tidak error selama transisi logout.
 */
export function useProfile(): ProfileWithClass {
  const { profile } = useAuth();
  const lastProfile = useRef(profile);
  if (profile) lastProfile.current = profile;
  if (!lastProfile.current) throw new Error('useProfile harus dipakai di dalam halaman yang sudah login.');
  return lastProfile.current;
}

export function useViewerScope(): ViewerScope {
  const state = useAuth();
  return useMemo(() => resolveViewerScope(state), [state]);
}
