import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { can, queryKeys, type AcademicPeriod, type StudentSummary } from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { EmptyState, LoadingView } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { PeriodPicker } from '@/components/features/period-picker';
import { ReportCardView } from '@/components/features/report-card-view';
import { StudentSwitcher } from '@/components/features/student-switcher';

export default function ReportsScreen() {
  const profile = useProfile();
  const scope = useViewerScope();
  const queryClient = useQueryClient();
  const activePeriod = useAcademicPeriod();
  const [period, setPeriod] = useState<AcademicPeriod | null>(null);
  const currentPeriod = period ?? activePeriod;

  const student: StudentSummary | null =
    profile.role === 'student'
      ? { id: profile.id, full_name: profile.full_name, identity_number: profile.identity_number, class_id: profile.class_id, class: profile.class }
      : scope.activeStudent;

  const reportCard = useQuery(queries.reportCard(student?.id ?? null, currentPeriod));
  const { refreshing, onRefresh } = useRefresh(() => queryClient.invalidateQueries({ queryKey: queryKeys.reportCards.all }));

  if (can(profile.role, 'report:manage')) {
    return (
      <Screen>
        <EmptyState
          icon="desktop-outline"
          title="Kelola rapor di versi web"
          description="Penulisan catatan wali kelas dan penerbitan rapor tersedia di aplikasi web agar lebih nyaman."
        />
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <StudentSwitcher />
      <PeriodPicker value={currentPeriod} onChange={setPeriod} />
      {!student ? (
        <EmptyState title="Data siswa belum terhubung" description="Hubungi admin sekolah untuk menautkan akun Anda." />
      ) : reportCard.isPending ? (
        <LoadingView />
      ) : reportCard.data?.published_at ? (
        <ReportCardView student={student} period={currentPeriod} reportCard={reportCard.data} />
      ) : (
        <EmptyState
          icon="document-text-outline"
          title="Rapor belum diterbitkan"
          description="Rapor tampil setelah wali kelas menerbitkannya. Pantau nilai harian di menu Nilai (KHS)."
        />
      )}
    </Screen>
  );
}
