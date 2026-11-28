import { createBrowserClient } from '@supabase/ssr';
import type { Database, SchoolClient } from '@sekolah/shared';
import { getSupabaseEnv } from '../env';

let client: SchoolClient | undefined;

/** Supabase client di browser; sesi disimpan di cookie agar terbaca middleware. */
export function getSupabaseBrowserClient(): SchoolClient {
  if (!client) {
    const { url, publishableKey } = getSupabaseEnv();
    client = createBrowserClient<Database>(url, publishableKey);
  }
  return client;
}
