import { Clock, MapPin } from 'lucide-react';
import { formatTimeRange, getLessonStatus, type ScheduleWithRelations } from '@sekolah/shared';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';

interface ScheduleItemProps {
  schedule: ScheduleWithRelations;
  /** Tampilkan kelas (untuk guru) atau nama guru (untuk siswa). */
  showClass?: boolean;
  /** Tandai sesi yang sedang berlangsung (khusus jadwal hari ini). */
  highlightNow?: boolean;
}

export function ScheduleItem({ schedule, showClass, highlightNow }: ScheduleItemProps) {
  const status = highlightNow ? getLessonStatus(schedule) : 'upcoming';
  const secondary = showClass ? schedule.class?.name : schedule.teacher?.full_name;

  return (
    <li
      className={cn(
        'flex items-center gap-4 rounded-xl border p-3 transition-colors',
        status === 'ongoing' ? 'border-primary-200 bg-primary-50' : 'border-slate-100 bg-white',
        status === 'done' && 'opacity-60',
      )}
    >
      <div className="flex w-20 shrink-0 flex-col items-center rounded-lg bg-slate-50 py-2 text-xs font-semibold text-slate-600">
        <Clock className="mb-1 size-4 text-primary-600" />
        {formatTimeRange(schedule.start_time, schedule.end_time)}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-slate-900">{schedule.subject?.name ?? '-'}</p>
        <p className="truncate text-sm text-slate-500">{secondary ?? '-'}</p>
        {schedule.room && (
          <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
            <MapPin className="size-3" /> {schedule.room}
          </p>
        )}
      </div>
      {status === 'ongoing' && <Badge tone="primary">Berlangsung</Badge>}
      {status === 'done' && <Badge>Selesai</Badge>}
    </li>
  );
}
