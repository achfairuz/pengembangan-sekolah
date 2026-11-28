import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { resolveAcademicPeriod, type AcademicPeriod, type SchoolSettings } from '@sekolah/shared';
import { queries } from '@/lib/api';

/** Pengaturan sekolah dari tabel school_settings. */
export function useSchoolSettings(): { settings: SchoolSettings | null; isLoading: boolean } {
  const query = useQuery(queries.settings());
  return { settings: query.data ?? null, isLoading: query.isPending };
}

export function useAcademicPeriod(): AcademicPeriod {
  const { settings } = useSchoolSettings();
  // Stabil antar render agar aman dipakai sebagai dependency useEffect.
  return useMemo(() => resolveAcademicPeriod(settings), [settings]);
}
