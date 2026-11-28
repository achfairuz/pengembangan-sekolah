import {
  createAuthStore,
  createQueries,
  createSchoolApi,
  type AuthStore,
  type SchoolApi,
  type SchoolQueries,
} from '@sekolah/shared';
import { getSupabaseBrowserClient } from './supabase/client';

// Dibuat malas (lazy) agar tidak pernah dieksekusi saat server rendering.
let api: SchoolApi | undefined;
let queries: SchoolQueries | undefined;
let authStore: AuthStore | undefined;

export function getApi(): SchoolApi {
  api ??= createSchoolApi(getSupabaseBrowserClient());
  return api;
}

export function getQueries(): SchoolQueries {
  queries ??= createQueries(getApi());
  return queries;
}

export function getAuthStore(): AuthStore {
  authStore ??= createAuthStore(getApi());
  return authStore;
}
