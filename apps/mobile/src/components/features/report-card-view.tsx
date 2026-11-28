import { StyleSheet, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import {
  colors,
  formatDate,
  getErrorMessage,
  getPredicateTone,
  getSemesterDateRange,
  radius,
  summarizeAttendance,
  type AcademicPeriod,
  type ReportCard,
  type StudentSummary,
} from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useStudyResults } from '@/hooks/use-study-results';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorView, LoadingView } from '@/components/ui/feedback';

interface Props {
  student: Pick<StudentSummary, 'id' | 'full_name' | 'identity_number' | 'class_id' | 'class'>;
  period: AcademicPeriod;
  reportCard: ReportCard;
}

/** Rapor semester versi mobile: nilai akhir, predikat, ketidakhadiran, catatan wali kelas. */
export function ReportCardView({ student, period, reportCard }: Props) {
  const results = useStudyResults(student.id, period);
  const attendances = useQuery(queries.studentAttendancesInRange(student.id, getSemesterDateRange(period.academicYear, period.semester)));
  const classes = useQuery(queries.classesDetailed());

  if (results.isPending) return <LoadingView />;
  if (results.error) return <ErrorView message={getErrorMessage(results.error)} onRetry={() => void results.refetch()} />;

  const attendance = summarizeAttendance(attendances.data ?? []);
  const homeroom = (classes.data ?? []).find((item) => item.id === student.class_id)?.homeroom_teacher;

  return (
    <View style={styles.gap}>
      <Card style={styles.gapSmall}>
        <AppText variant="heading">{student.full_name}</AppText>
        <AppText variant="caption">
          NIS {student.identity_number ?? '-'} · {student.class?.name ?? '-'} · Wali kelas {homeroom?.full_name ?? '-'}
        </AppText>
        {reportCard.published_at && <Badge label={`Diterbitkan ${formatDate(reportCard.published_at)}`} tone="success" />}
      </Card>

      <Card style={styles.table}>
        {results.summary.rows.length === 0 ? (
          <EmptyState title="Belum ada nilai" />
        ) : (
          results.summary.rows.map((row, index) => (
            <View key={row.subjectId} style={[styles.row, index > 0 && styles.divider]}>
              <View style={styles.flex}>
                <AppText variant="subtitle">{row.subjectName}</AppText>
                <AppText variant="caption">
                  KKM {row.kkm} · {row.predicate?.description ?? '-'} · {row.passed ? 'Tuntas' : 'Belum tuntas'}
                </AppText>
              </View>
              <AppText variant="heading" color={row.passed ? colors.text : '#dc2626'}>
                {row.finalScore}
              </AppText>
              <Badge label={row.predicate?.letter ?? '-'} tone={getPredicateTone(row.predicate, results.predicates)} />
            </View>
          ))
        )}
        <View style={[styles.row, styles.divider, styles.total]}>
          <AppText variant="subtitle" style={styles.flex}>
            Rata-rata
          </AppText>
          <AppText variant="heading">{results.summary.overallAverage}</AppText>
          <Badge label={results.summary.overallPredicate?.letter ?? '-'} tone="primary" />
        </View>
      </Card>

      <Card style={styles.gapSmall}>
        <AppText variant="subtitle">Ketidakhadiran</AppText>
        <View style={styles.attendance}>
          {[
            ['Sakit', attendance.sick],
            ['Izin', attendance.permit],
            ['Alpa', attendance.absent],
          ].map(([label, value]) => (
            <View key={label} style={styles.attendanceItem}>
              <AppText variant="heading">{value}</AppText>
              <AppText variant="caption">{label}</AppText>
            </View>
          ))}
        </View>
      </Card>

      <Card style={styles.gapSmall}>
        <AppText variant="subtitle">Catatan wali kelas</AppText>
        <AppText variant="body">{reportCard.homeroom_note || 'Belum ada catatan.'}</AppText>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 12 },
  gapSmall: { gap: 6 },
  flex: { flex: 1 },
  table: { padding: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingVertical: 12 },
  divider: { borderTopWidth: 1, borderTopColor: colors.gray[100] },
  total: { backgroundColor: colors.gray[50] },
  attendance: { flexDirection: 'row', gap: 8 },
  attendanceItem: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.md, backgroundColor: colors.gray[50] },
});
