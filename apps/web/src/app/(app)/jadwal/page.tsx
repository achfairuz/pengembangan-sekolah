'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react';
import { DAY_LABELS, isAdminRole, SCHOOL_DAY_OPTIONS, getDateOfWeekday, getIsoDayOfWeek, sortByTime } from '@sekolah/shared';
import { useViewerScope } from '@/hooks/use-auth';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Card, CardBody } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chip-group';
import { EmptyState } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page-header';
import { ClassPicker } from '@/components/features/shared/class-picker';
import { HolidayNotice } from '@/components/features/schedule/holiday-notice';
import { ScheduleItem } from '@/components/features/schedule/schedule-item';

const defaultDay = () => Math.min(getIsoDayOfWeek(), 6);

export default function SchedulePage() {
  const scope = useViewerScope();
  const queries = useSchoolQueries();
  const [day, setDay] = useState(defaultDay);
  const [adminClassId, setAdminClassId] = useState<string | null>(null);

  const isAdmin = isAdminRole(scope.role);
  const classId = isAdmin ? adminClassId : scope.classId;
  const filter = { classId, teacherId: scope.teacherId, dayOfWeek: day };
  const query = useQuery(queries.schedules(filter, Boolean(classId || scope.teacherId)));

  return (
    <>
      <PageHeader
        title="Jadwal Pelajaran"
        description={scope.role === 'teacher' ? 'Jadwal mengajar Anda minggu ini.' : 'Jadwal pelajaran kelas minggu ini.'}
      />

      <div className="mb-4 space-y-3">
        {isAdmin && <ClassPicker value={adminClassId} onChange={setAdminClassId} />}
        <ChipGroup label="Pilih hari" options={SCHOOL_DAY_OPTIONS} value={day} onChange={setDay} />
      </div>

      <Card>
        <CardBody>
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-slate-900">
            <CalendarDays className="size-5 text-primary-700" /> {DAY_LABELS[day]}
          </h2>
          <HolidayNotice date={getDateOfWeekday(day)} />
          {classId || scope.teacherId ? (
            <AsyncContent
              query={query}
              isEmpty={isEmptyArray}
              empty={<EmptyState title={`Tidak ada pelajaran hari ${DAY_LABELS[day]}`} />}
            >
              {(schedules) => (
                <ul className="space-y-2">
                  {sortByTime(schedules).map((schedule) => (
                    <ScheduleItem
                      key={schedule.id}
                      schedule={schedule}
                      showClass={scope.role === 'teacher'}
                      highlightNow={day === getIsoDayOfWeek()}
                    />
                  ))}
                </ul>
              )}
            </AsyncContent>
          ) : (
            <EmptyState title="Kelas belum ditentukan" description="Hubungi admin sekolah untuk mengatur kelas Anda." />
          )}
        </CardBody>
      </Card>
    </>
  );
}
