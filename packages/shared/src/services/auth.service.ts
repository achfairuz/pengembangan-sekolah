import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import type { SchoolClient } from '../client';
import type { SignInInput } from '../types/domain';
import { toAppError } from '../lib/errors';

export function createAuthService(db: SchoolClient) {
  return {
    async signIn({ email, password }: SignInInput): Promise<Session> {
      const { data, error } = await db.auth.signInWithPassword({ email: email.trim(), password });
      if (error) throw toAppError(error);
      return data.session;
    },

    async signOut(): Promise<void> {
      const { error } = await db.auth.signOut();
      if (error) throw toAppError(error);
    },

    async getSession(): Promise<Session | null> {
      const { data, error } = await db.auth.getSession();
      if (error) throw toAppError(error);
      return data.session;
    },

    async updatePassword(password: string): Promise<void> {
      const { error } = await db.auth.updateUser({ password });
      if (error) throw toAppError(error);
    },

    /** Mengembalikan fungsi untuk berhenti berlangganan. */
    onAuthStateChange(callback: (event: AuthChangeEvent, session: Session | null) => void): () => void {
      const { data } = db.auth.onAuthStateChange(callback);
      return () => data.subscription.unsubscribe();
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
