import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import {
  ASSESSMENT_KIND_LABELS,
  EXAM_AVAILABILITY_META,
  can,
  formatDateTime,
  getExamAvailability,
} from '@sekolah/shared';
import { queries } from '@/lib/api';
import { useProfile, useViewerScope } from '@/hooks/use-auth';
import { useRefresh } from '@/hooks/use-refresh';
import { AppText } from '@/components/ui/app-text';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/feedback';
import { Screen } from '@/components/ui/screen';
import { StudentSwitcher } from '@/components/features/student-switcher';

export default function ExamsScreen() {
  const profile = useProfile();
  const scope = useViewerScope();
  const exams = useQuery(queries.exams({ classId: scope.classId }, Boolean(scope.classId)));
  const attempts = useQuery(queries.myAttempts(scope.studentId));
  const { refreshing, onRefresh } = useRefresh(exams.refetch, attempts.refetch);
  const isStudent = profile.role === 'student';

  if (can(profile.role, 'exam:create')) {
    return (
      <Screen>
        <EmptyState
          icon="desktop-outline"
          title="Kelola soal di versi web"
          description="Membuat soal, import CSV/Excel, kunci jawaban, dan koreksi tersedia di aplikasi web."
        />
      </Screen>
    );
  }

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <StudentSwitcher />
      {!scope.classId ? (
        <EmptyState title="Data siswa belum terhubung" description="Hubungi admin sekolah." />
      ) : (
        <AsyncContent query={exams} isEmpty={isEmptyArray} empty={<EmptyState icon="create-outline" title="Belum ada kuis atau ujian" />}>
          {(rows) => (
            <View style={styles.list}>
              {rows.map((exam) => {
                const attempt = (attempts.data ?? []).find((item) => item.assessment_id === exam.id);
                const availability = getExamAvailability(exam, attempt);
                const meta = EXAM_AVAILABILITY_META[availability];
                const canTake = isStudent && (availability === 'open' || availability === 'in_progress');
                return (
                  <Card key={exam.id} style={styles.card}>
                    <View style={styles.badges}>
                      <Badge label={ASSESSMENT_KIND_LABELS[exam.kind]} tone={exam.kind === 'exam' ? 'danger' : 'info'} />
                      <Badge label={meta.label} tone={meta.tone} />
                    </View>
                    <AppText variant="subtitle">{exam.title}</AppText>
                    <AppText variant="caption">
                      {exam.subject?.name} · {exam.duration_minutes} menit
                    </AppText>
                    <AppText variant="caption">
                      {formatDateTime(exam.start_at)} – {formatDateTime(exam.end_at)}
                    </AppText>
                    {attempt?.status === 'submitted' && exam.show_score && (
                      <AppText variant="body">
                        Nilai: <AppText variant="heading">{attempt.needs_review ? 'menunggu koreksi' : Number(attempt.score ?? 0)}</AppText>
                      </AppText>
                    )}
                    {canTake && (
                      <Button
                        title={availability === 'in_progress' ? 'Lanjutkan' : 'Kerjakan'}
                        onPress={() => router.push({ pathname: '/exam/[id]', params: { id: exam.id } })}
                      />
                    )}
                  </Card>
                );
              })}
            </View>
          )}
        </AsyncContent>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: 10 },
  card: { gap: 6 },
  badges: { flexDirection: 'row', gap: 6 },
});
