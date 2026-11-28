'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileClock } from 'lucide-react';
import { can, type AcademicPeriod, type StudentSummary } from '@sekolah/shared';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useSchoolQueries } from '@/hooks/use-school-query';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { Card, CardBody } from '@/components/ui/card';
import { EmptyState, SkeletonList } from '@/components/ui/feedback';
import { PageHeader } from '@/components/ui/page-header';
import { StudentSwitcher } from '@/components/features/dashboard/student-switcher';
import { PeriodPicker } from '@/components/features/grades/period-picker';
import { ReportCardView } from '@/components/features/reports/report-card-view';
import { ReportManager } from '@/components/features/reports/report-manager';
import { StudentNotLinked } from '@/components/features/shared/student-not-linked';

/** Rapor untuk siswa sendiri / anak (orang tua). Hanya tampil bila sudah diterbitkan. */
function MyReportCard({ student }: { student: StudentSummary }) {
  const queries = useSchoolQueries();
  const activePeriod = useAcademicPeriod();
  const [period, setPeriod] = useState<AcademicPeriod | null>(null);
  const currentPeriod = period ?? activePeriod;
  const reportCard = useQuery(queries.reportCard(student.id, currentPeriod));

  return (
    <div className="space-y-4">
      <div className="print:hidden">
        <PeriodPicker value={currentPeriod} onChange={setPeriod} />
      </div>
      {reportCard.isPending ? (
        <SkeletonList rows={5} />
      ) : reportCard.data?.published_at ? (
        <ReportCardView student={student} period={currentPeriod} reportCard={reportCard.data} />
      ) : (
        <Card>
          <CardBody>
            <EmptyState
              icon={<FileClock className="size-6" />}
              title="Rapor belum diterbitkan"
              description="Rapor tampil setelah wali kelas menerbitkannya. Sementara itu, pantau perkembangan nilai di menu Nilai (KHS)."
            />
          </CardBody>
        </Card>
      )}
    </div>
  );
}

export default function ReportsPage() {
  const profile = useProfile();
  const scope = useViewerScope();

  if (can(profile.role, 'report:manage')) {
    return (
      <>
        <div className="print:hidden">
          <PageHeader title="Rapor" description="Tulis catatan wali kelas dan terbitkan rapor agar bisa dilihat siswa & orang tua." />
        </div>
        <ReportManager />
      </>
    );
  }

  const student: StudentSummary | null =
    profile.role === 'student'
      ? { id: profile.id, full_name: profile.full_name, identity_number: profile.identity_number, class_id: profile.class_id, class: profile.class }
      : scope.activeStudent;

  return (
    <>
      <div className="print:hidden">
        <PageHeader title="Rapor" description="Laporan hasil belajar per semester." />
        <div className="mb-4">
          <StudentSwitcher />
        </div>
      </div>
      {student ? <MyReportCard student={student} /> : <StudentNotLinked />}
    </>
  );
}
