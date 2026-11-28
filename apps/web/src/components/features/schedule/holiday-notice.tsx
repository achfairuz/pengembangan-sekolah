'use client';

import { useQuery } from '@tanstack/react-query';
import { PartyPopper } from 'lucide-react';
import { findHolidayOn, formatDate } from '@sekolah/shared';
import { useSchoolQueries } from '@/hooks/use-school-query';

/** Pemberitahuan bila tanggal tertentu adalah hari libur (dari kalender akademik). */
export function HolidayNotice({ date }: { date: string }) {
  const queries = useSchoolQueries();
  const { data: events = [] } = useQuery(queries.events({ from: date, to: date }));
  const holiday = findHolidayOn(date, events);
  if (!holiday) return null;

  return (
    <div role="status" className="mb-3 flex items-start gap-3 rounded-xl border border-green-200 bg-green-50 p-3 text-sm">
      <PartyPopper className="mt-0.5 size-5 shrink-0 text-green-700" />
      <div>
        <p className="font-semibold text-green-900">Libur: {holiday.title}</p>
        <p className="text-green-800">
          {formatDate(holiday.start_date, { day: 'numeric', month: 'long' })} – {formatDate(holiday.end_date)}. Tidak ada kegiatan belajar.
        </p>
      </div>
    </div>
  );
}
