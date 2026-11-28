import { cache } from 'react';
import { createSchoolApi, createSchoolClient, type SchoolSettings } from '@sekolah/shared';
import { getSupabaseEnv } from '../env';

/**
 * Pengaturan sekolah untuk dipakai di server (metadata halaman). Tanpa sesi:
 * tabel school_settings memang boleh dibaca publik. Gagal = null (pakai fallback).
 */
export const getSchoolSettingsOnServer = cache(async (): Promise<SchoolSettings | null> => {
  try {
    const client = createSchoolClient(getSupabaseEnv(), { auth: { persistSession: false } });
    return await createSchoolApi(client).settings.get();
  } catch {
    return null;
  }
});
