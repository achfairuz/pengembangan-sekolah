import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  ATTENDANCE_LABELS,
  ATTENDANCE_OPTIONS,
  ATTENDANCE_TONES,
  colors,
  formatDate,
  radius,
  summarizeAttendance,
  toneColors,
} from '@sekolah/shared';
import { queries } from '@/lib/api';
import { AppText } from '@/components/ui/app-text';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';

export function AttendanceOverview({ studentId }: { studentId: string }) {
  const query = useQuery(queries.studentAttendances(studentId));

  return (
    <AsyncContent
      query={query}
      isEmpty={isEmptyArray}
      empty={<EmptyState title="Belum ada data absensi" description="Data muncul setelah guru mengisi absensi." />}
    >
      {(records) => {
        const summary = summarizeAttendance(records);
        return (
          <View style={styles.gap}>
            <View style={styles.hero}>
              <AppText variant="caption" color={colors.primary[100]}>
                Persentase kehadiran
              </AppText>
              <AppText variant="title" color={colors.white} style={styles.heroValue}>
                {summary.presentRate}%
              </AppText>
              <AppText variant="caption" color={colors.primary[200]}>
                {summary.total} hari tercatat
              </AppText>
            </View>

            <View style={styles.grid}>
              {ATTENDANCE_OPTIONS.map((option) => {
                const tone = toneColors[ATTENDANCE_TONES[option.value]];
                return (
                  <View key={option.value} style={[styles.stat, { backgroundColor: tone.background }]}>
                    <AppText variant="heading" color={tone.foreground}>
                      {summary[option.value]}
                    </AppText>
                    <AppText variant="caption" color={tone.foreground}>
                      {option.label}
                    </AppText>
                  </View>
                );
              })}
            </View>

            <Card style={styles.list}>
              {records.map((record, index) => (
                <View key={record.id} style={[styles.item, index > 0 && styles.divider]}>
                  <AppText variant="body" style={styles.flex}>
                    {formatDate(record.date, { weekday: 'long', day: 'numeric', month: 'short' })}
                  </AppText>
                  <Badge label={ATTENDANCE_LABELS[record.status]} tone={ATTENDANCE_TONES[record.status]} />
                </View>
              ))}
            </Card>
          </View>
        );
      }}
    </AsyncContent>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 16 },
  flex: { flex: 1 },
  hero: { backgroundColor: colors.primary[700], borderRadius: radius.lg, padding: 20 },
  heroValue: { fontSize: 36, marginVertical: 2 },
  grid: { flexDirection: 'row', gap: 8 },
  stat: { flex: 1, alignItems: 'center', borderRadius: radius.md, paddingVertical: 12 },
  list: { padding: 0 },
  item: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, gap: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.gray[100] },
});
