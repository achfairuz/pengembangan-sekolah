import { createAuthStore, createQueries, createSchoolApi } from '@sekolah/shared';
import { supabase } from './supabase';

export const api = createSchoolApi(supabase);
export const queries = createQueries(api);
export const authStore = createAuthStore(api);
