import type { Json } from '../types/database';
import type { ExamAttempt, OnlineAssessment, QuestionOption, QuestionType } from '../types/domain';
import type { Tone } from '../constants/labels';

// ---------- Konversi data JSON dari database ----------
export function toStringArray(value: Json | undefined): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

export function toOptions(value: Json | undefined): QuestionOption[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) =>
    item && typeof item === 'object' && !Array.isArray(item) && typeof item.id === 'string'
      ? [{ id: item.id, text: typeof item.text === 'string' ? item.text : '' }]
      : [],
  );
}

// ---------- Jenis soal ----------
export const OPTION_IDS = ['A', 'B', 'C', 'D', 'E'] as const;
export const TRUE_FALSE_OPTIONS: QuestionOption[] = [
  { id: 'TRUE', text: 'Benar' },
  { id: 'FALSE', text: 'Salah' },
];

export const hasOptions = (type: QuestionType) => type === 'single_choice' || type === 'multiple_choice';
export const isAutoGraded = (type: QuestionType) => type !== 'essay';

/** Jawaban dianggap terisi bila ada minimal satu nilai yang tidak kosong. */
export const isAnswered = (answer: string[]) => answer.some((item) => item.trim() !== '');

/** Teks kunci jawaban yang mudah dibaca (untuk tampilan & cetak kunci). */
export function describeKey(type: QuestionType, answer: string[]): string {
  if (type === 'true_false') return answer[0] === 'TRUE' ? 'Benar' : answer[0] === 'FALSE' ? 'Salah' : '-';
  if (type === 'short_answer') return answer.join(' / ') || '-';
  if (type === 'essay') return 'Dinilai manual';
  return answer.join(', ') || '-';
}

// ---------- Status ketersediaan ujian bagi siswa ----------
export type ExamAvailability = 'upcoming' | 'open' | 'in_progress' | 'submitted' | 'missed' | 'closed';

export const EXAM_AVAILABILITY_META: Record<ExamAvailability, { label: string; tone: Tone }> = {
  upcoming: { label: 'Belum dimulai', tone: 'neutral' },
  open: { label: 'Bisa dikerjakan', tone: 'primary' },
  in_progress: { label: 'Sedang dikerjakan', tone: 'warning' },
  submitted: { label: 'Sudah dikumpulkan', tone: 'success' },
  missed: { label: 'Terlewat', tone: 'danger' },
  closed: { label: 'Ditutup', tone: 'neutral' },
};

export function getExamAvailability(
  assessment: Pick<OnlineAssessment, 'start_at' | 'end_at' | 'status'>,
  attempt: Pick<ExamAttempt, 'status' | 'deadline_at'> | null | undefined,
  now: Date = new Date(),
): ExamAvailability {
  if (attempt?.status === 'submitted') return 'submitted';
  if (attempt?.status === 'in_progress') {
    return new Date(attempt.deadline_at).getTime() > now.getTime() ? 'in_progress' : 'submitted';
  }
  if (assessment.status === 'closed') return 'closed';
  if (now.getTime() < new Date(assessment.start_at).getTime()) return 'upcoming';
  if (now.getTime() > new Date(assessment.end_at).getTime()) return 'missed';
  return 'open';
}

// ---------- Waktu ----------
export function getRemainingSeconds(deadline: string, now: Date = new Date()): number {
  return Math.max(0, Math.floor((new Date(deadline).getTime() - now.getTime()) / 1000));
}

/** 754 -> "12:34", 3754 -> "1:02:34" */
export function formatCountdown(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value: number) => String(value).padStart(2, '0');
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/** Alasan pelanggaran yang dicatat ke server. */
export const VIOLATION_REASONS = {
  tabHidden: 'Meninggalkan halaman ujian',
  windowBlur: 'Berpindah ke jendela lain',
  fullscreenExit: 'Keluar dari layar penuh',
  appBackground: 'Keluar dari aplikasi',
} as const;
