import { assertSupabaseConfig } from '@sekolah/shared';

// Akses langsung `process.env.NEXT_PUBLIC_*` agar di-inline oleh Next saat build.
export function getSupabaseEnv() {
  return assertSupabaseConfig({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
}
