import { useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { can, queryKeys } from '@sekolah/shared';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { EmptyState } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { AttendanceOverview } from '@/components/features/attendance-overview';
import { AttendanceRecorder } from '@/components/features/attendance-recorder';
import { StudentSwitcher } from '@/components/features/student-switcher';

export default function AttendanceScreen() {
  const profile = useProfile();
  const scope = useViewerScope();
  const queryClient = useQueryClient();
  const isStaff = can(profile.role, 'attendance:record');
  const { refreshing, onRefresh } = useRefresh(() => queryClient.invalidateQueries({ queryKey: queryKeys.attendances.all }));

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Stack.Screen options={{ title: isStaff ? 'Input Absensi' : 'Absensi' }} />
      {isStaff ? (
        <AttendanceRecorder />
      ) : (
        <>
          <StudentSwitcher />
          {scope.studentId ? (
            <AttendanceOverview studentId={scope.studentId} />
          ) : (
            <EmptyState title="Data siswa belum terhubung" description="Hubungi admin sekolah untuk menautkan akun Anda." />
          )}
        </>
      )}
    </Screen>
  );
}
