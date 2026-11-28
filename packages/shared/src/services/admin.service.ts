import type { SchoolClient } from '../client';
import type { AccountProfileInput, AccountSummary, CreateAccountInput, UserRole } from '../types/domain';
import { assertOk, unwrap } from '../lib/errors';

const PROFILE_SELECT = '*, class:classes!profiles_class_id_fkey(id, name)';

/**
 * Manajemen akun oleh admin. Pembuatan akun / reset sandi / hapus akun memakai
 * fungsi database (RPC) yang hanya mengizinkan admin — tidak perlu backend.
 */
export function createAdminService(db: SchoolClient) {
  return {
    /** Daftar akun (per role, atau semua bila role kosong), digabung dengan email & login terakhir. */
    async listAccounts(role?: UserRole): Promise<AccountSummary[]> {
      let profileQuery = db.from('profiles').select(PROFILE_SELECT);
      if (role) profileQuery = profileQuery.eq('role', role);
      const [profiles, accounts] = await Promise.all([
        profileQuery.order('full_name'),
        db.rpc('admin_list_accounts'),
      ]);
      const byId = new Map(unwrap(accounts).map((account) => [account.id, account]));
      return unwrap(profiles).map((profile) => ({
        ...profile,
        email: byId.get(profile.id)?.email ?? null,
        last_sign_in_at: byId.get(profile.id)?.last_sign_in_at ?? null,
      }));
    },

    /** Membuat akun login + profil sekaligus. Mengembalikan id pengguna baru. */
    async createAccount(input: CreateAccountInput): Promise<string> {
      return unwrap(
        await db.rpc('admin_create_user', {
          p_email: input.email.trim(),
          p_password: input.password,
          p_full_name: input.fullName.trim(),
          p_role: input.role,
          p_identity_number: input.identityNumber?.trim() || null,
          p_class_id: input.classId || null,
          p_phone: input.phone?.trim() || null,
        }),
      );
    },

    async updateProfile(userId: string, input: AccountProfileInput): Promise<void> {
      assertOk(
        await db
          .from('profiles')
          .update({
            full_name: input.fullName.trim(),
            identity_number: input.identityNumber?.trim() || null,
            class_id: input.classId === undefined ? undefined : input.classId || null,
            phone: input.phone?.trim() || null,
          })
          .eq('id', userId),
      );
    },

    async setPassword(userId: string, password: string): Promise<void> {
      assertOk(await db.rpc('admin_set_password', { p_user_id: userId, p_password: password }));
    },

    async deleteAccount(userId: string): Promise<void> {
      assertOk(await db.rpc('admin_delete_user', { p_user_id: userId }));
    },

    // ----- Relasi orang tua - anak -----
    async listParentLinks(): Promise<{ parent_id: string; student_id: string }[]> {
      return unwrap(await db.from('parent_students').select('parent_id, student_id'));
    },

    /** Ganti seluruh anak yang tertaut ke akun orang tua. */
    async setChildren(parentId: string, studentIds: string[]): Promise<void> {
      assertOk(await db.from('parent_students').delete().eq('parent_id', parentId));
      if (studentIds.length === 0) return;
      assertOk(await db.from('parent_students').insert(studentIds.map((studentId) => ({ parent_id: parentId, student_id: studentId }))));
    },
  };
}

export type AdminService = ReturnType<typeof createAdminService>;
