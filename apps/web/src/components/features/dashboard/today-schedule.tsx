'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react';
import { DAY_LABELS, getIsoDayOfWeek, sortByTime, toISODate, type ViewerScope } from '@sekolah/shared';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { ROUTES } from '@/lib/routes';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { HolidayNotice } from '@/components/features/schedule/holiday-notice';
import { ScheduleItem } from '@/components/features/schedule/schedule-item';

export function TodaySchedule({ scope }: { scope: ViewerScope }) {
  const queries = useSchoolQueries();
  const today = getIsoDayOfWeek();
  const hasScope = Boolean(scope.classId || scope.teacherId);
  const query = useQuery(
    queries.schedules({ classId: scope.classId, teacherId: scope.teacherId, dayOfWeek: today }, hasScope),
  );

  return (
    <Card>
      <CardHeader
        icon={<CalendarDays className="size-5" />}
        title="Jadwal Hari Ini"
        description={DAY_LABELS[today]}
        action={
          <Link href={ROUTES.schedule} className="text-sm font-semibold text-primary-700 hover:underline">
            Lihat semua
          </Link>
        }
      />
      <CardBody>
        <HolidayNotice date={toISODate()} />
        {hasScope ? (
          <AsyncContent
            query={query}
            isEmpty={isEmptyArray}
            empty={<EmptyState title="Tidak ada pelajaran hari ini" description="Selamat beristirahat!" />}
          >
            {(schedules) => (
              <ul className="space-y-2">
                {sortByTime(schedules).map((schedule) => (
                  <ScheduleItem key={schedule.id} schedule={schedule} showClass={scope.role === 'teacher'} highlightNow />
                ))}
              </ul>
            )}
          </AsyncContent>
        ) : (
          <EmptyState title="Pilih kelas di halaman Jadwal" description="Admin dapat melihat jadwal semua kelas." />
        )}
      </CardBody>
    </Card>
  );
}
