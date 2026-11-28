'use client';

import { useQuery } from '@tanstack/react-query';
import { Award, Ban, BookOpen, CalendarDays, ClipboardList, MessageSquareWarning, TrendingUp, TriangleAlert, UserCheck } from 'lucide-react';
import {
  can,
  currentMonth,
  formatCurrencyCompact,
  getMonthRange,
  getDueStatus,
  getIsoDayOfWeek,
  summarizeAttendance,
  type ViewerScope,
} from '@sekolah/shared';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { useStudyResults } from '@/hooks/use-study-results';
import { StatCard } from '@/components/ui/stat-card';

const placeholder = (loading: boolean, value: string | number) => (loading ? '…' : value);

function StudentStats({ scope }: { scope: ViewerScope }) {
  const queries = useSchoolQueries();
  const attendances = useQuery(queries.studentAttendances(scope.studentId));
  const period = useAcademicPeriod();
  const results = useStudyResults(scope.studentId, period);
  const assignments = useQuery(queries.assignments({ classId: scope.classId }, Boolean(scope.classId)));

  const attendance = summarizeAttendance(attendances.data ?? []);
  const { overallAverage, overallPredicate } = results.summary;
  const activeAssignments = (assignments.data ?? []).filter((item) => getDueStatus(item.due_at) !== 'overdue').length;

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <StatCard
        label="Kehadiran"
        value={placeholder(attendances.isPending, `${attendance.presentRate}%`)}
        hint={`${attendance.present} dari ${attendance.total} hari`}
        icon={<UserCheck className="size-5" />}
        tone="success"
      />
      <StatCard
        label="Rata-rata nilai"
        value={placeholder(results.isPending, overallAverage || '-')}
        hint={overallPredicate ? `Predikat ${overallPredicate.letter} · semester ini` : 'Belum ada nilai'}
        icon={<Award className="size-5" />}
        tone="primary"
      />
      <StatCard
        label="Tugas aktif"
        value={placeholder(assignments.isPending, activeAssignments)}
        hint="Belum lewat tenggat"
        icon={<ClipboardList className="size-5" />}
        tone="warning"
      />
    </div>
  );
}

function TeacherStats({ scope }: { scope: ViewerScope }) {
  const queries = useSchoolQueries();
  const schedules = useQuery(queries.schedules({ teacherId: scope.teacherId }));
  const assignments = useQuery(queries.assignments({ teacherId: scope.teacherId }));

  const all = schedules.data ?? [];
  const todayCount = all.filter((item) => item.day_of_week === getIsoDayOfWeek()).length;
  const classCount = new Set(all.map((item) => item.class_id)).size;
  const activeAssignments = (assignments.data ?? []).filter((item) => getDueStatus(item.due_at) !== 'overdue').length;

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <StatCard label="Mengajar hari ini" value={placeholder(schedules.isPending, `${todayCount} sesi`)} icon={<CalendarDays className="size-5" />} />
      <StatCard label="Kelas diampu" value={placeholder(schedules.isPending, classCount)} icon={<BookOpen className="size-5" />} tone="info" />
      <StatCard
        label="Tugas aktif"
        value={placeholder(assignments.isPending, activeAssignments)}
        icon={<ClipboardList className="size-5" />}
        tone="warning"
      />
    </div>
  );
}

/** Admin: ringkasan keuangan bulan ini. Super admin: + kendala baru & akun diblokir. */
function AdminStats({ scope }: { scope: ViewerScope }) {
  const queries = useSchoolQueries();
  const isSuperadmin = can(scope.role, 'system:manage');
  const summary = useQuery(queries.financeSummary(getMonthRange(currentMonth())));
  const tickets = useQuery({ ...queries.tickets('open'), enabled: isSuperadmin });
  const accounts = useQuery({ ...queries.allAccounts(), enabled: isSuperadmin });

  return (
    <div className={`grid gap-3 sm:grid-cols-2 ${isSuperadmin ? 'lg:grid-cols-4' : ''}`}>
      <StatCard
        label="Pemasukan bulan ini"
        value={placeholder(summary.isPending, formatCurrencyCompact(summary.data?.income ?? 0))}
        icon={<TrendingUp className="size-5" />}
        tone="success"
      />
      <StatCard
        label="Tunggakan siswa"
        value={placeholder(summary.isPending, formatCurrencyCompact(summary.data?.outstanding ?? 0))}
        icon={<TriangleAlert className="size-5" />}
        tone="warning"
      />
      {isSuperadmin && (
        <>
          <StatCard
            label="Laporan kendala baru"
            value={placeholder(tickets.isPending, tickets.data?.length ?? 0)}
            icon={<MessageSquareWarning className="size-5" />}
            tone="danger"
          />
          <StatCard
            label="Akun diblokir"
            value={placeholder(accounts.isPending, (accounts.data ?? []).filter((account) => account.blocked_at).length)}
            icon={<Ban className="size-5" />}
            tone="neutral"
          />
        </>
      )}
    </div>
  );
}

export function SummaryStats({ scope }: { scope: ViewerScope }) {
  if (scope.role === 'teacher') return <TeacherStats scope={scope} />;
  if (can(scope.role, 'finance:manage')) return <AdminStats scope={scope} />;
  if (scope.studentId) return <StudentStats scope={scope} />;
  return null;
}
