import type { SchoolClient } from '../client';
import type { AcademicPeriod, SchoolSettings, SchoolSettingsInput } from '../types/domain';
import { getCurrentAcademicYear, getCurrentSemester } from '../lib/date';
import { assertOk, unwrapMaybe } from '../lib/errors';

export function createSettingsService(db: SchoolClient) {
  return {
    /** Pengaturan sekolah; bisa diakses tanpa login (untuk halaman login). */
    async get(): Promise<SchoolSettings | null> {
      return unwrapMaybe(await db.from('school_settings').select('*').maybeSingle());
    },

    /** Simpan pengaturan (satu baris, id = true). Hanya admin (RLS). */
    async save(input: SchoolSettingsInput): Promise<void> {
      assertOk(
        await db.from('school_settings').upsert({
          id: true,
          app_name: input.appName.trim(),
          school_name: input.schoolName.trim(),
          address: input.address?.trim() || null,
          phone: input.phone?.trim() || null,
          email: input.email?.trim() || null,
          payment_info: input.paymentInfo?.trim() || null,
          academic_year: input.academicYear.trim(),
          semester: input.semester,
        }),
      );
    },
  };
}

/**
 * Periode akademik aktif dari pengaturan sekolah. Bila admin belum mengisi
 * pengaturan, dihitung dari tanggal hari ini agar aplikasi tetap berjalan.
 */
export function resolveAcademicPeriod(settings: SchoolSettings | null | undefined): AcademicPeriod {
  return {
    academicYear: settings?.academic_year ?? getCurrentAcademicYear(),
    semester: settings?.semester ?? getCurrentSemester(),
  };
}

export type SettingsService = ReturnType<typeof createSettingsService>;
