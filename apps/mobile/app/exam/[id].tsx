import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ASSESSMENT_KIND_LABELS,
  EXAM_AVAILABILITY_META,
  colors,
  formatDateTime,
  getErrorMessage,
  getExamAvailability,
  queryKeys,
  radius,
  type ExamAttempt,
} from '@sekolah/shared';
import { api, queries } from '@/lib/api';
import { useProfile } from '@/hooks/use-auth';
import { AppText } from '@/components/ui/app-text';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorView, LoadingView } from '@/components/ui/feedback';
import { ExamRunner } from '@/components/features/exam-runner';

const RULES = [
  'Keluar dari aplikasi (tombol home / pindah aplikasi) dicatat sebagai pelanggaran.',
  'Tombol kembali dinonaktifkan selama ujian.',
  'Screenshot dan rekam layar diblokir.',
  'Jawaban tersimpan otomatis. Waktu tetap berjalan walau aplikasi ditutup.',
];

export default function ExamScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const profile = useProfile();
  const queryClient = useQueryClient();
  const exam = useQuery(queries.exam(id));
  const myAttempt = useQuery(queries.myAttempt(id, profile.id));
  const [active, setActive] = useState<ExamAttempt | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [starting, setStarting] = useState(false);

  if (exam.isPending || myAttempt.isPending) return <LoadingView />;
  if (exam.isError) return <ErrorView message={getErrorMessage(exam.error)} onRetry={() => void exam.refetch()} />;

  if (active?.status === 'in_progress') {
    return (
      <ExamRunner
        exam={exam.data}
        attempt={active}
        onFinished={() => {
          setActive(null);
          void queryClient.invalidateQueries({ queryKey: queryKeys.exams.all });
          void myAttempt.refetch();
        }}
      />
    );
  }

  const attempt = myAttempt.data ?? null;
  const availability = getExamAvailability(exam.data, attempt);
  const data = exam.data;

  const start = async () => {
    setStarting(true);
    try {
      const started = await api.exams.startAttempt(id);
      if (started.status === 'submitted') await myAttempt.refetch();
      else setActive(started);
    } catch (error) {
      Alert.alert('Tidak bisa memulai', getErrorMessage(error));
    } finally {
      setStarting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 24 }]}>
      <Pressable onPress={() => router.back()} style={styles.back} hitSlop={8} accessibilityRole="button" accessibilityLabel="Kembali">
        <Ionicons name="chevron-back" size={22} color={colors.primary[700]} />
        <AppText variant="label" color={colors.primary[700]}>
          Kembali
        </AppText>
      </Pressable>

      <Card style={styles.gap}>
        <View style={styles.badges}>
          <Badge label={ASSESSMENT_KIND_LABELS[data.kind]} tone={data.kind === 'exam' ? 'danger' : 'info'} />
          <Badge label={EXAM_AVAILABILITY_META[availability].label} tone={EXAM_AVAILABILITY_META[availability].tone} />
        </View>
        <AppText variant="title">{data.title}</AppText>
        <AppText variant="caption">
          {data.subject?.name} · {data.class?.name}
        </AppText>
        <View style={styles.stats}>
          <View style={styles.stat}>
            <AppText variant="caption">Durasi</AppText>
            <AppText variant="heading">{data.duration_minutes} mnt</AppText>
          </View>
          <View style={styles.stat}>
            <AppText variant="caption">Batas akhir</AppText>
            <AppText variant="label">{formatDateTime(data.end_at)}</AppText>
          </View>
        </View>
        {data.instructions && <AppText variant="body">{data.instructions}</AppText>}
      </Card>

      {availability === 'submitted' && attempt ? (
        <Card style={[styles.gap, styles.center]}>
          <Ionicons name="checkmark-circle" size={48} color="#16a34a" />
          <AppText variant="heading">Jawaban sudah dikumpulkan</AppText>
          {data.show_score && (
            <AppText variant="title" color={colors.primary[700]}>
              {attempt.needs_review ? 'Menunggu koreksi' : `Nilai ${attempt.score ?? 0}`}
            </AppText>
          )}
          {attempt.violations > 0 && (
            <AppText variant="caption" color="#dc2626">
              Tercatat {attempt.violations} pelanggaran.
            </AppText>
          )}
        </Card>
      ) : availability === 'open' || availability === 'in_progress' ? (
        <>
          <Card style={[styles.gap, styles.rules]}>
            <AppText variant="subtitle" color="#92400e">
              Mode ujian terkunci
            </AppText>
            {[...RULES, `Setelah ${data.max_violations} pelanggaran, jawaban otomatis dikumpulkan.`].map((rule) => (
              <View key={rule} style={styles.rule}>
                <Ionicons name="shield-checkmark-outline" size={16} color="#92400e" />
                <AppText variant="body" style={styles.flex}>
                  {rule}
                </AppText>
              </View>
            ))}
          </Card>
          <Pressable onPress={() => setAgreed(!agreed)} style={styles.agree} accessibilityRole="checkbox" accessibilityState={{ checked: agreed }}>
            <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={22} color={colors.primary[700]} />
            <AppText variant="body" style={styles.flex}>
              Saya sudah membaca aturan dan akan mengerjakan dengan jujur.
            </AppText>
          </Pressable>
          <Button
            title={availability === 'in_progress' ? 'Lanjutkan Ujian' : 'Mulai Ujian'}
            size="lg"
            disabled={!agreed || profile.role !== 'student'}
            loading={starting}
            onPress={() => void start()}
          />
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: 16, gap: 14 },
  flex: { flex: 1 },
  gap: { gap: 8 },
  center: { alignItems: 'center' },
  back: { flexDirection: 'row', alignItems: 'center', gap: 2, alignSelf: 'flex-start' },
  badges: { flexDirection: 'row', gap: 6 },
  stats: { flexDirection: 'row', gap: 10, marginTop: 4 },
  stat: { flex: 1, padding: 12, borderRadius: radius.md, backgroundColor: colors.gray[50], gap: 2 },
  rules: { backgroundColor: '#fffbeb', borderColor: '#fde68a' },
  rule: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  agree: { flexDirection: 'row', gap: 10, alignItems: 'center' },
});
