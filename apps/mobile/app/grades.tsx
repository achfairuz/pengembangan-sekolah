import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { can, queryKeys, type AcademicPeriod } from '@sekolah/shared';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { EmptyState } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { GradeInput } from '@/components/features/grade-input';
import { KhsView } from '@/components/features/khs-view';
import { PeriodPicker } from '@/components/features/period-picker';
import { StudentSwitcher } from '@/components/features/student-switcher';

export default function GradesScreen() {
  const profile = useProfile();
  const scope = useViewerScope();
  const queryClient = useQueryClient();
  const activePeriod = useAcademicPeriod();
  const [period, setPeriod] = useState<AcademicPeriod | null>(null);
  const isStaff = can(profile.role, 'grade:create');
  const { refreshing, onRefresh } = useRefresh(() => queryClient.invalidateQueries({ queryKey: queryKeys.grades.all }));

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Stack.Screen options={{ title: isStaff ? 'Input Nilai' : 'Nilai (KHS)' }} />
      {isStaff ? (
        <GradeInput />
      ) : (
        <>
          <StudentSwitcher />
          <PeriodPicker value={period ?? activePeriod} onChange={setPeriod} />
          {scope.studentId ? (
            <KhsView studentId={scope.studentId} period={period ?? activePeriod} />
          ) : (
            <EmptyState title="Data siswa belum terhubung" description="Hubungi admin sekolah untuk menautkan akun Anda." />
          )}
        </>
      )}
    </Screen>
  );
}
