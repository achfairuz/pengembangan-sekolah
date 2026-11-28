'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys, resolveAcademicPeriod, type AcademicPeriod, type SchoolSettings } from '@sekolah/shared';
import { getApi } from '@/lib/api';

/**
 * Pengaturan sekolah dari database. `queryFn` dibuat di sini (bukan lewat
 * getQueries) agar Supabase client tidak pernah dibuat saat server rendering.
 */
export function useSchoolSettings(): { settings: SchoolSettings | null; isLoading: boolean } {
  const query = useQuery({
    queryKey: queryKeys.settings(),
    queryFn: () => getApi().settings.get(),
    staleTime: 10 * 60 * 1000,
  });
  return { settings: query.data ?? null, isLoading: query.isPending };
}

export function useAcademicPeriod(): AcademicPeriod {
  const { settings } = useSchoolSettings();
  // Stabil antar render agar aman dipakai sebagai dependency useEffect.
  return useMemo(() => resolveAcademicPeriod(settings), [settings]);
}
