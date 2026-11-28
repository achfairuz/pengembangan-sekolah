import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { colors, getDueStatus, getIsoDayOfWeek, radius, summarizeAttendance, toneColors, type Tone, type ViewerScope } from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useAcademicPeriod } from '@/hooks/use-school-settings';
import { useStudyResults } from '@/hooks/use-study-results';
import { AppText } from '@/components/ui/app-text';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

interface Stat {
  icon: IconName;
  label: string;
  value: string | number;
  tone: Tone;
}

function StatRow({ stats, loading }: { stats: Stat[]; loading: boolean }) {
  return (
    <View style={styles.card}>
      {stats.map((stat, index) => (
        <View key={stat.label} style={[styles.stat, index > 0 && styles.divider]}>
          <View style={[styles.icon, { backgroundColor: toneColors[stat.tone].background }]}>
            <Ionicons name={stat.icon} size={18} color={toneColors[stat.tone].foreground} />
          </View>
          <AppText variant="heading">{loading ? '…' : stat.value}</AppText>
          <AppText variant="caption" numberOfLines={1}>
            {stat.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

function LearnerStats({ scope }: { scope: ViewerScope }) {
  const period = useAcademicPeriod();
  const attendances = useQuery(queries.studentAttendances(scope.studentId));
  const results = useStudyResults(scope.studentId, period);
  const assignments = useQuery(queries.assignments({ classId: scope.classId }, Boolean(scope.classId)));

  const attendance = summarizeAttendance(attendances.data ?? []);
  const active = (assignments.data ?? []).filter((item) => getDueStatus(item.due_at) !== 'overdue').length;

  return (
    <StatRow
      loading={attendances.isPending || results.isPending}
      stats={[
        { icon: 'checkmark-done-outline', label: 'Kehadiran', value: `${attendance.presentRate}%`, tone: 'success' },
        { icon: 'ribbon-outline', label: 'Rata-rata', value: results.summary.overallAverage || '-', tone: 'primary' },
        { icon: 'clipboard-outline', label: 'Tugas aktif', value: active, tone: 'warning' },
      ]}
    />
  );
}

function TeacherStats({ scope }: { scope: ViewerScope }) {
  const schedules = useQuery(queries.schedules({ teacherId: scope.teacherId }));
  const assignments = useQuery(queries.assignments({ teacherId: scope.teacherId }));
  const all = schedules.data ?? [];

  return (
    <StatRow
      loading={schedules.isPending}
      stats={[
        { icon: 'time-outline', label: 'Sesi hari ini', value: all.filter((item) => item.day_of_week === getIsoDayOfWeek()).length, tone: 'primary' },
        { icon: 'people-outline', label: 'Kelas diampu', value: new Set(all.map((item) => item.class_id)).size, tone: 'info' },
        {
          icon: 'clipboard-outline',
          label: 'Tugas aktif',
          value: (assignments.data ?? []).filter((item) => getDueStatus(item.due_at) !== 'overdue').length,
          tone: 'warning',
        },
      ]}
    />
  );
}

/** Ringkasan angka penting di Beranda sesuai role. */
export function HomeStats({ scope }: { scope: ViewerScope }) {
  if (scope.role === 'teacher') return <TeacherStats scope={scope} />;
  if (scope.studentId) return <LearnerStats scope={scope} />;
  return null;
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    paddingVertical: 14,
    shadowColor: '#0f172a',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 4 },
  divider: { borderLeftWidth: 1, borderLeftColor: colors.gray[100] },
  icon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
});
