import type { Schedule } from '../types/domain';

const toMinutes = (time: string) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

export type LessonStatus = 'done' | 'ongoing' | 'upcoming';

/** Status sesi pelajaran hari ini berdasarkan jam sekarang. */
export function getLessonStatus(schedule: Pick<Schedule, 'start_time' | 'end_time'>, now: Date = new Date()): LessonStatus {
  const current = now.getHours() * 60 + now.getMinutes();
  if (current >= toMinutes(schedule.end_time)) return 'done';
  if (current >= toMinutes(schedule.start_time)) return 'ongoing';
  return 'upcoming';
}

export function sortByTime<T extends Pick<Schedule, 'start_time'>>(items: T[]): T[] {
  return [...items].sort((a, b) => toMinutes(a.start_time) - toMinutes(b.start_time));
}
