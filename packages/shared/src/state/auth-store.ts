import type { SchoolApi } from '../services';
import type { ProfileWithClass, SignInInput, StudentSummary } from '../types/domain';
import { getErrorMessage } from '../lib/errors';

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated';

export interface AuthState {
  status: AuthStatus;
  profile: ProfileWithClass | null;
  /** Email login (dari sesi Supabase Auth). */
  email: string | null;
  /** Anak yang terhubung (khusus orang tua). */
  students: StudentSummary[];
  /** Siswa yang sedang dilihat datanya: diri sendiri (siswa) atau anak terpilih (orang tua). */
  activeStudentId: string | null;
  error: string | null;
}

export const INITIAL_AUTH_STATE: AuthState = {
  status: 'loading',
  profile: null,
  email: null,
  students: [],
  activeStudentId: null,
  error: null,
};

/**
 * Store sesi framework-agnostic (tanpa React). Di aplikasi dipakai lewat
 * `useSyncExternalStore`, sehingga logika auth hanya ditulis sekali.
 */
export function createAuthStore(api: SchoolApi) {
  let state: AuthState = INITIAL_AUTH_STATE;
  let currentUserId: string | null = null;
  let currentEmail: string | null = null;
  let initialized = false;
  const listeners = new Set<() => void>();

  const setState = (patch: Partial<AuthState>) => {
    state = { ...state, ...patch };
    listeners.forEach((listener) => listener());
  };

  async function loadUser(userId: string | null): Promise<void> {
    if (!userId) {
      setState({ ...INITIAL_AUTH_STATE, status: 'unauthenticated', error: state.error });
      return;
    }

    try {
      const profile = await api.profiles.getById(userId);
      if (profile.blocked_at) {
        // Akun diblokir super admin: putus sesi dan beri tahu alasannya.
        if (currentUserId !== userId) return;
        setState({
          ...INITIAL_AUTH_STATE,
          status: 'unauthenticated',
          error: `Akun Anda diblokir${profile.blocked_reason ? `: ${profile.blocked_reason}` : ''}. Hubungi admin sekolah.`,
        });
        await api.auth.signOut().catch(() => undefined);
        return;
      }
      const students = profile.role === 'parent' ? await api.profiles.listChildren(userId) : [];
      if (currentUserId !== userId) return; // user sudah berganti

      const keepSelection = students.some((student) => student.id === state.activeStudentId);
      const activeStudentId =
        profile.role === 'student' ? profile.id : keepSelection ? state.activeStudentId : (students[0]?.id ?? null);

      setState({ status: 'authenticated', profile, email: currentEmail, students, activeStudentId, error: null });
    } catch (error) {
      if (currentUserId !== userId) return;
      // Sesi ada tetapi profil tidak bisa dimuat: keluarkan agar tidak terjebak.
      setState({
        ...INITIAL_AUTH_STATE,
        status: 'unauthenticated',
        error: getErrorMessage(error, 'Profil pengguna tidak ditemukan.'),
      });
      await api.auth.signOut().catch(() => undefined);
    }
  }

  return {
    getState: (): AuthState => state,

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    /** Mulai mendengarkan perubahan sesi. Kembalikan fungsi cleanup. */
    start(): () => void {
      return api.auth.onAuthStateChange((_event, session) => {
        const userId = session?.user.id ?? null;
        if (initialized && userId === currentUserId) return; // mis. TOKEN_REFRESHED
        initialized = true;
        currentUserId = userId;
        currentEmail = session?.user.email ?? null;
        if (userId && state.status === 'authenticated') setState({ status: 'loading' });
        // Ditunda agar tidak memanggil Supabase di dalam callback auth (menghindari deadlock).
        setTimeout(() => void loadUser(userId), 0);
      });
    },

    async signIn(input: SignInInput): Promise<void> {
      setState({ error: null });
      await api.auth.signIn(input);
    },

    async signOut(): Promise<void> {
      await api.auth.signOut();
    },

    async refreshProfile(): Promise<void> {
      await loadUser(currentUserId);
    },

    setActiveStudent(studentId: string): void {
      if (state.students.some((student) => student.id === studentId)) setState({ activeStudentId: studentId });
    },
  };
}

export type AuthStore = ReturnType<typeof createAuthStore>;
