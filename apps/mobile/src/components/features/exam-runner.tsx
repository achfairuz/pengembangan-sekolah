import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import {
  QUESTION_TYPE_LABELS,
  colors,
  formatCountdown,
  getErrorMessage,
  getRemainingSeconds,
  isAnswered,
  radius,
  type ExamAttempt,
  type OnlineAssessmentWithRelations,
  type ViolationResult,
} from '@sekolah/shared';
import { api } from '@/lib/api';
import { useExamLockdown } from '@/hooks/use-exam-lockdown';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { ErrorView, LoadingView } from '@/components/ui/feedback';
import { QuestionAnswer } from './question-answer';

const TEXT_SAVE_DELAY_MS = 700;

interface Props {
  exam: OnlineAssessmentWithRelations;
  attempt: ExamAttempt;
  onFinished: () => void;
}

/** Layar pengerjaan ujian di HP (mode terkunci). */
export function ExamRunner({ exam, attempt, onFinished }: Props) {
  const insets = useSafeAreaInsets();
  const questions = useQuery({
    queryKey: ['exam-run', attempt.id],
    queryFn: () => api.exams.getAttemptQuestions(attempt.id),
    staleTime: Infinity,
  });

  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [remaining, setRemaining] = useState(() => getRemainingSeconds(attempt.deadline_at));
  const [violation, setViolation] = useState<ViolationResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const finishedRef = useRef(false);

  useEffect(() => {
    if (questions.data) setAnswers(Object.fromEntries(questions.data.map((question) => [question.id, question.answer])));
  }, [questions.data]);

  const finish = useCallback(async () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setSubmitting(true);
    timers.current.forEach((timer) => clearTimeout(timer));
    try {
      await api.exams.submitAttempt(attempt.id);
    } finally {
      onFinished();
    }
  }, [attempt.id, onFinished]);

  useExamLockdown((reason) => {
    if (finishedRef.current) return;
    void api.exams
      .recordViolation(attempt.id, reason)
      .then((result) => {
        if (result.submitted) {
          finishedRef.current = true;
          onFinished();
        } else {
          setViolation(result);
        }
      })
      .catch(() => undefined);
  });

  useEffect(() => {
    const tick = setInterval(() => {
      const seconds = getRemainingSeconds(attempt.deadline_at);
      setRemaining(seconds);
      if (seconds === 0) void finish();
    }, 1000);
    return () => clearInterval(tick);
  }, [attempt.deadline_at, finish]);

  const persist = useCallback(
    (questionId: string, value: string[]) => {
      setSaving('saving');
      api.exams
        .saveAnswer(attempt.id, questionId, value)
        .then(() => setSaving('saved'))
        .catch((error: unknown) => {
          setSaving('error');
          if (getErrorMessage(error).includes('Waktu habis')) void finish();
        });
    },
    [attempt.id, finish],
  );

  const changeAnswer = (questionId: string, value: string[], typed: boolean) => {
    setAnswers((current) => ({ ...current, [questionId]: value }));
    const existing = timers.current.get(questionId);
    if (existing) clearTimeout(existing);
    if (!typed) return persist(questionId, value);
    timers.current.set(
      questionId,
      setTimeout(() => persist(questionId, value), TEXT_SAVE_DELAY_MS),
    );
  };

  const list = questions.data ?? [];
  const current = list[index];
  const unanswered = useMemo(() => list.filter((question) => !isAnswered(answers[question.id] ?? [])).length, [list, answers]);

  if (questions.isPending) return <LoadingView label="Menyiapkan soal..." />;
  if (questions.isError) return <ErrorView message={getErrorMessage(questions.error)} onRetry={() => void questions.refetch()} />;
  if (!current) return <ErrorView message="Soal tidak ditemukan." />;

  const confirmSubmit = () =>
    Alert.alert(
      'Kumpulkan jawaban?',
      unanswered > 0 ? `Masih ada ${unanswered} soal belum dijawab. Jawaban tidak bisa diubah setelah dikumpulkan.` : 'Jawaban tidak bisa diubah setelah dikumpulkan.',
      [
        { text: 'Periksa lagi', style: 'cancel' },
        { text: 'Kumpulkan', onPress: () => void finish() },
      ],
    );

  const toggleFlag = () =>
    setFlagged((currentFlags) => {
      const next = new Set(currentFlags);
      if (next.has(current.id)) next.delete(current.id);
      else next.add(current.id);
      return next;
    });

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View style={styles.flex}>
          <AppText variant="subtitle" numberOfLines={1}>
            {exam.title}
          </AppText>
          <AppText variant="caption" color={saving === 'error' ? '#dc2626' : undefined}>
            {saving === 'saving' ? 'Menyimpan...' : saving === 'saved' ? 'Jawaban tersimpan' : saving === 'error' ? 'Gagal menyimpan, cek koneksi' : `${list.length} soal`}
          </AppText>
        </View>
        <View style={[styles.timer, remaining <= 300 && styles.timerDanger]}>
          <Ionicons name="time-outline" size={16} color={remaining <= 300 ? '#b91c1c' : colors.primary[700]} />
          <AppText variant="label" color={remaining <= 300 ? '#b91c1c' : colors.primary[700]}>
            {formatCountdown(remaining)}
          </AppText>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.navigator} style={styles.navigatorWrap}>
        {list.map((question, position) => {
          const answered = isAnswered(answers[question.id] ?? []);
          const isFlagged = flagged.has(question.id);
          return (
            <Pressable
              key={question.id}
              onPress={() => setIndex(position)}
              accessibilityLabel={`Soal ${position + 1}`}
              style={[styles.number, answered && styles.numberAnswered, isFlagged && styles.numberFlagged, position === index && styles.numberActive]}
            >
              <AppText variant="label" color={answered || isFlagged ? colors.white : colors.gray[600]}>
                {position + 1}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <View style={styles.meta}>
          <View style={styles.badge}>
            <AppText variant="label" color={colors.white}>
              Soal {index + 1}/{list.length}
            </AppText>
          </View>
          <AppText variant="caption" style={styles.flex}>
            {QUESTION_TYPE_LABELS[current.type]} · {current.points} poin
          </AppText>
          <Pressable onPress={toggleFlag} style={[styles.flag, flagged.has(current.id) && styles.flagActive]} hitSlop={6}>
            <Ionicons name="flag" size={14} color={flagged.has(current.id) ? '#92400e' : colors.gray[500]} />
            <AppText variant="caption" color={flagged.has(current.id) ? '#92400e' : undefined}>
              Ragu
            </AppText>
          </Pressable>
        </View>
        <AppText variant="body" style={styles.prompt}>
          {current.prompt}
        </AppText>
        <QuestionAnswer
          question={current}
          value={answers[current.id] ?? []}
          onChange={(value) => changeAnswer(current.id, value, current.type === 'short_answer' || current.type === 'essay')}
        />
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Button title="Sebelumnya" variant="secondary" disabled={index === 0} onPress={() => setIndex(index - 1)} />
        {index < list.length - 1 ? (
          <View style={styles.flex}>
            <Button title="Berikutnya" onPress={() => setIndex(index + 1)} />
          </View>
        ) : (
          <View style={styles.flex}>
            <Button title="Kumpulkan" loading={submitting} onPress={confirmSubmit} />
          </View>
        )}
      </View>

      <Modal visible={violation !== null} transparent animationType="fade" onRequestClose={() => undefined}>
        <View style={styles.overlay}>
          <View style={styles.dialog}>
            <Ionicons name="warning" size={40} color="#dc2626" />
            <AppText variant="heading" style={styles.center}>
              Peringatan pelanggaran
            </AppText>
            <AppText variant="body" style={styles.center}>
              Anda keluar dari aplikasi saat ujian ({violation?.violations} dari {violation?.max}). Bila mencapai batas, jawaban otomatis dikumpulkan.
            </AppText>
            <Button title="Kembali ke ujian" onPress={() => setViolation(null)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  center: { textAlign: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  timer: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 12, paddingVertical: 6, borderRadius: radius.full, backgroundColor: colors.primary[50] },
  timerDanger: { backgroundColor: '#fee2e2' },
  navigatorWrap: { flexGrow: 0, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  navigator: { gap: 6, paddingHorizontal: 16, paddingVertical: 10 },
  number: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.gray[300],
    backgroundColor: colors.white,
  },
  numberAnswered: { backgroundColor: colors.primary[700], borderColor: colors.primary[700] },
  numberFlagged: { backgroundColor: '#f59e0b', borderColor: '#f59e0b' },
  numberActive: { borderWidth: 3, borderColor: colors.primary[200] },
  body: { padding: 16, gap: 14, paddingBottom: 40 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: { backgroundColor: colors.primary[700], borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  flag: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm },
  flagActive: { backgroundColor: '#fef3c7' },
  prompt: { fontSize: 17, lineHeight: 26, color: colors.text },
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingTop: 12,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.8)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', backgroundColor: colors.white, borderRadius: radius.lg, padding: 24, gap: 12, alignItems: 'stretch' },
});
