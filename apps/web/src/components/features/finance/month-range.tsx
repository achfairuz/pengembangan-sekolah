'use client';

import { useMemo, useState } from 'react';
import { currentMonth, formatPeriod, getMonthRange, type DateRange } from '@sekolah/shared';
import { TextField } from '@/components/ui/form-field';

/** Rentang bulan (default: bulan berjalan) → rentang tanggal untuk query. */
export function useMonthRange() {
  const [from, setFrom] = useState(currentMonth());
  const [to, setTo] = useState(currentMonth());
  const range = useMemo<DateRange>(() => {
    const [start, end] = from <= to ? [from, to] : [to, from];
    return { from: getMonthRange(start).from, to: getMonthRange(end).to };
  }, [from, to]);
  const label = from === to ? formatPeriod(from) : `${formatPeriod(from <= to ? from : to)} – ${formatPeriod(from <= to ? to : from)}`;
  return { from, to, setFrom, setTo, range, label };
}

export function MonthRangePicker({ state }: { state: ReturnType<typeof useMonthRange> }) {
  const year = state.from.slice(0, 4);
  return (
    <div className="flex flex-wrap items-end gap-3">
      <TextField label="Dari bulan" type="month" value={state.from} onChange={(e) => e.target.value && state.setFrom(e.target.value)} />
      <TextField label="Sampai bulan" type="month" value={state.to} onChange={(e) => e.target.value && state.setTo(e.target.value)} />
      <div className="flex gap-1 pb-0.5">
        <button
          type="button"
          className="h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-600 hover:bg-slate-50"
          onClick={() => {
            state.setFrom(currentMonth());
            state.setTo(currentMonth());
          }}
        >
          Bulan ini
        </button>
        <button
          type="button"
          className="h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-600 hover:bg-slate-50"
          onClick={() => {
            state.setFrom(`${year}-01`);
            state.setTo(`${year}-12`);
          }}
        >
          Tahun {year}
        </button>
      </div>
    </div>
  );
}
