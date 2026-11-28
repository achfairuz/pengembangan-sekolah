import { createClient, type SupabaseClient, type SupabaseClientOptions } from '@supabase/supabase-js';
import type { Database } from './types/database';
import { AppError } from './lib/errors';

export type SchoolClient = SupabaseClient<Database>;

export interface SupabaseConfig {
  url: string;
  /** Publishable key (`sb_publishable_...`) atau anon key lama — aman untuk klien. */
  publishableKey: string;
}

/** Memastikan env Supabase terisi agar error konfigurasi terlihat jelas sejak awal. */
export function assertSupabaseConfig(config: Partial<SupabaseConfig>): SupabaseConfig {
  if (!config.url || !config.publishableKey) {
    throw new AppError(
      'Konfigurasi Supabase belum diisi. Salin .env.example lalu isi URL dan publishable key.',
      'CONFIG_MISSING',
    );
  }
  return { url: config.url, publishableKey: config.publishableKey };
}

/** Membuat Supabase client bertipe untuk platform apa pun (mobile, script, test). */
export function createSchoolClient(
  config: Partial<SupabaseConfig>,
  options?: SupabaseClientOptions<'public'>,
): SchoolClient {
  const { url, publishableKey } = assertSupabaseConfig(config);
  return createClient<Database>(url, publishableKey, options);
}
