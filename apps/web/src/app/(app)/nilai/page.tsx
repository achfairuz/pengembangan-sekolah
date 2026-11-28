'use client';

import { useState } from 'react';
import { can, type AcademicPeriod } from '@sekolah/shared';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { PageHeader } from '@/components/ui/page-header';
import { StudentSwitcher } from '@/components/features/dashboard/student-switcher';
import { GradeInput } from '@/components/features/grades/grade-input';
import { KhsTable } from '@/components/features/grades/khs-table';
import { PeriodPicker } from '@/components/features/grades/period-picker';
import { StudentNotLinked } from '@/components/features/shared/student-not-linked';

export default function GradesPage() {
  const profile = useProfile();
  const scope = useViewerScope();
  const activePeriod = useAcademicPeriod();
  const [period, setPeriod] = useState<AcademicPeriod | null>(null);

  if (can(profile.role, 'grade:create')) {
    return (
      <>
        <PageHeader title="Input Nilai" description="Masukkan nilai kuis, ulangan harian, tugas, PTS, PAS, dan lainnya per kelas." />
        <GradeInput />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Nilai (KHS)" description="Kartu hasil studi: rincian nilai tiap jenis penilaian per mata pelajaran." />
      <div className="mb-4 space-y-3">
        <StudentSwitcher />
        <PeriodPicker value={period ?? activePeriod} onChange={setPeriod} />
      </div>
      {scope.studentId ? <KhsTable studentId={scope.studentId} period={period ?? activePeriod} /> : <StudentNotLinked />}
    </>
  );
}
