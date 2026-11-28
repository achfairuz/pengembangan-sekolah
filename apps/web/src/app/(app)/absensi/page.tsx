'use client';

import { can } from '@sekolah/shared';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { PageHeader } from '@/components/ui/page-header';
import { AttendanceOverview } from '@/components/features/attendance/attendance-overview';
import { AttendanceRecorder } from '@/components/features/attendance/attendance-recorder';
import { StudentSwitcher } from '@/components/features/dashboard/student-switcher';
import { StudentNotLinked } from '@/components/features/shared/student-not-linked';

export default function AttendancePage() {
  const profile = useProfile();
  const scope = useViewerScope();

  if (can(profile.role, 'attendance:record')) {
    return (
      <>
        <PageHeader title="Input Absensi" description="Catat kehadiran siswa per kelas setiap hari." />
        <AttendanceRecorder />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Absensi" description="Rekap kehadiran di sekolah." />
      <div className="mb-4">
        <StudentSwitcher />
      </div>
      {scope.studentId ? <AttendanceOverview studentId={scope.studentId} /> : <StudentNotLinked />}
    </>
  );
}
