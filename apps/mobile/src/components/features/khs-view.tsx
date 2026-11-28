import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, getErrorMessage, getPredicateTone, radius, type AcademicPeriod } from '@sekolah/shared';
import { useStudyResults } from '@/hooks/use-study-results';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState, ErrorView, LoadingView } from '@/components/ui/feedback';

/** KHS: rata-rata tiap jenis penilaian per mapel + nilai akhir berbobot. */
export function KhsView({ studentId, period }: { studentId: string; period: AcademicPeriod }) {
  const { summary, assessmentTypes, predicates, isPending, error, refetch } = useStudyResults(studentId, period);
  const [expanded, setExpanded] = useState<string | null>(null);

  if (isPending) return <LoadingView />;
  if (error) return <ErrorView message={getErrorMessage(error)} onRetry={() => void refetch()} />;
  if (summary.rows.length === 0) return <EmptyState icon="ribbon-outline" title="Belum ada nilai di semester ini" />;

  return (
    <View style={styles.gap}>
      <View style={styles.hero}>
        <View style={styles.flex}>
          <AppText variant="caption" color={colors.primary[100]}>
            Rata-rata nilai akhir
          </AppText>
          <AppText variant="title" color={colors.white} style={styles.heroValue}>
            {summary.overallAverage}
          </AppText>
          <AppText variant="caption" color={colors.primary[200]}>
            Tuntas KKM {summary.passedCount}/{summary.rows.length} mapel
          </AppText>
        </View>
        {summary.overallPredicate && (
          <View style={styles.predicate}>
            <AppText variant="title" color={colors.white}>
              {summary.overallPredicate.letter}
            </AppText>
          </View>
        )}
      </View>

      {summary.rows.map((row) => {
        const open = expanded === row.subjectId;
        return (
          <Card key={row.subjectId} style={styles.card}>
            <Pressable
              onPress={() => setExpanded(open ? null : row.subjectId)}
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              style={styles.row}
            >
              <View style={styles.flex}>
                <AppText variant="subtitle">{row.subjectName}</AppText>
                <AppText variant="caption">
                  KKM {row.kkm} · {row.passed ? 'Tuntas' : 'Belum tuntas'}
                </AppText>
              </View>
              <AppText variant="heading" color={row.passed ? colors.text : '#dc2626'}>
                {row.finalScore}
              </AppText>
              <Badge label={row.predicate?.letter ?? '-'} tone={getPredicateTone(row.predicate, predicates)} />
              <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={18} color={colors.gray[400]} />
            </Pressable>

            <View style={styles.types}>
              {assessmentTypes.map((type) => (
                <View key={type.id} style={styles.typeChip}>
                  <AppText variant="caption">{type.code}</AppText>
                  <AppText variant="label">{row.scoresByType[type.id] ?? '–'}</AppText>
                </View>
              ))}
            </View>

            {open &&
              row.grades.map((grade) => (
                <View key={grade.id} style={styles.detail}>
                  <Badge label={grade.assessment_type?.code ?? '-'} tone="info" />
                  <AppText variant="body" style={styles.flex}>
                    {grade.description ?? grade.assessment_type?.name}
                  </AppText>
                  <AppText variant="subtitle">{Number(grade.score)}</AppText>
                </View>
              ))}
          </Card>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: 12 },
  flex: { flex: 1 },
  hero: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.primary[700], borderRadius: radius.lg, padding: 20 },
  heroValue: { fontSize: 32 },
  predicate: { backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 8 },
  card: { padding: 0, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, paddingBottom: 8 },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 16, paddingBottom: 12 },
  typeChip: { alignItems: 'center', minWidth: 48, paddingVertical: 4, paddingHorizontal: 8, borderRadius: radius.sm, backgroundColor: colors.gray[50] },
  detail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: colors.gray[100],
  },
});
