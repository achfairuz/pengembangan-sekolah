import type { CalendarEvent } from '../types/domain';

/** Apakah tanggal (YYYY-MM-DD) berada di dalam rentang agenda. */
export function isDateInEvent(date: string, event: Pick<CalendarEvent, 'start_date' | 'end_date'>): boolean {
  return date >= event.start_date && date <= event.end_date;
}

/** Agenda libur yang berlaku pada tanggal tertentu (null bila hari sekolah biasa). */
export function findHolidayOn(date: string, events: CalendarEvent[]): CalendarEvent | null {
  return events.find((event) => event.type === 'holiday' && isDateInEvent(date, event)) ?? null;
}

/** Kelompokkan agenda per bulan (`YYYY-MM`) berdasarkan tanggal mulai. */
export function groupEventsByMonth(events: CalendarEvent[]): { month: string; events: CalendarEvent[] }[] {
  const groups = new Map<string, CalendarEvent[]>();
  for (const event of events) {
    const month = event.start_date.slice(0, 7);
    groups.set(month, [...(groups.get(month) ?? []), event]);
  }
  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, items]) => ({ month, events: items }));
}
