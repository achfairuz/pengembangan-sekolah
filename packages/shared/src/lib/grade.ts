import type { GradeEntry, GradePredicate } from '../types/domain';
import type { Tone } from '../constants/labels';

export function average(values: number[]): number {
  if (values.length === 0) return 0;
  const total = values.reduce((sum, value) => sum + value, 0);
  return Math.round((total / values.length) * 10) / 10;
}

/** Predikat dari skala di database (tabel grade_predicates). */
export function getPredicate(score: number, scale: GradePredicate[]): GradePredicate | null {
  return [...scale].sort((a, b) => Number(b.min_score) - Number(a.min_score)).find((item) => score >= Number(item.min_score)) ?? null;
}

const PREDICATE_TONE_BY_RANK: Tone[] = ['success', 'primary', 'warning'];

/** Warna predikat berdasarkan peringkat di skala (teratas hijau, terbawah merah). */
export function getPredicateTone(predicate: GradePredicate | null, scale: GradePredicate[]): Tone {
  if (!predicate) return 'neutral';
  const rank = [...scale].sort((a, b) => Number(b.min_score) - Number(a.min_score)).findIndex((item) => item.letter === predicate.letter);
  return rank === scale.length - 1 ? 'danger' : (PREDICATE_TONE_BY_RANK[rank] ?? 'warning');
}

/** Parse input nilai dari form. Mengembalikan null bila tidak valid (bukan 0-100). */
export function parseScore(value: string): number | null {
  const normalized = value.trim().replace(',', '.');
  if (normalized === '') return null;
  const score = Number(normalized);
  return Number.isFinite(score) && score >= 0 && score <= 100 ? score : null;
}

/** Ubah state form `{ studentId: "85" }` menjadi entri nilai; input kosong dilewati. */
export function collectScoreEntries(scores: Record<string, string>): {
  entries: GradeEntry[];
  invalidStudentIds: string[];
} {
  const entries: GradeEntry[] = [];
  const invalidStudentIds: string[] = [];

  for (const [studentId, raw] of Object.entries(scores)) {
    if (raw.trim() === '') continue;
    const score = parseScore(raw);
    if (score === null) invalidStudentIds.push(studentId);
    else entries.push({ studentId, score });
  }

  return { entries, invalidStudentIds };
}
