import type { AssessmentType, GradePredicate, GradeWithRelations, Subject } from '../types/domain';
import { average, getPredicate } from './grade';

/** Satu baris KHS / rapor: nilai satu mapel dalam satu semester. */
export interface StudyResultRow {
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  category: string;
  kkm: number;
  /** Rata-rata per jenis penilaian (key = assessment_type_id); null bila belum ada nilai. */
  scoresByType: Record<string, number | null>;
  /** Nilai akhir berbobot sesuai bobot jenis penilaian. */
  finalScore: number;
  passed: boolean;
  predicate: GradePredicate | null;
  grades: GradeWithRelations[];
}

export interface StudyResultSummary {
  rows: StudyResultRow[];
  overallAverage: number;
  passedCount: number;
  overallPredicate: GradePredicate | null;
}

/**
 * Menghitung KHS / nilai rapor:
 * nilai akhir mapel = Σ(rata-rata jenis × bobot) / Σ(bobot jenis yang sudah ada nilainya).
 * Bobot, KKM, dan predikat semuanya dari database.
 */
export function buildStudyResults(
  grades: GradeWithRelations[],
  subjects: Subject[],
  assessmentTypes: AssessmentType[],
  predicates: GradePredicate[],
): StudyResultSummary {
  const subjectById = new Map(subjects.map((subject) => [subject.id, subject]));
  const bySubject = new Map<string, GradeWithRelations[]>();
  for (const grade of grades) {
    const list = bySubject.get(grade.subject_id) ?? [];
    list.push(grade);
    bySubject.set(grade.subject_id, list);
  }

  const rows: StudyResultRow[] = Array.from(bySubject.entries()).map(([subjectId, subjectGrades]) => {
    const subject = subjectById.get(subjectId);
    const scoresByType: Record<string, number | null> = {};
    let weightedTotal = 0;
    let weightSum = 0;

    for (const type of assessmentTypes) {
      const scores = subjectGrades.filter((grade) => grade.assessment_type_id === type.id).map((grade) => Number(grade.score));
      const typeAverage = scores.length > 0 ? average(scores) : null;
      scoresByType[type.id] = typeAverage;
      if (typeAverage !== null) {
        weightedTotal += typeAverage * Number(type.weight);
        weightSum += Number(type.weight);
      }
    }

    const finalScore =
      weightSum > 0
        ? Math.round((weightedTotal / weightSum) * 10) / 10
        : average(subjectGrades.map((grade) => Number(grade.score)));
    const kkm = subject?.kkm ?? 0;

    return {
      subjectId,
      subjectName: subject?.name ?? subjectGrades[0]?.subject?.name ?? 'Mata pelajaran',
      subjectCode: subject?.code ?? subjectGrades[0]?.subject?.code ?? '-',
      category: subject?.category ?? '-',
      kkm,
      scoresByType,
      finalScore,
      passed: finalScore >= kkm,
      predicate: getPredicate(finalScore, predicates),
      grades: subjectGrades,
    };
  });

  rows.sort((a, b) => a.category.localeCompare(b.category) || a.subjectName.localeCompare(b.subjectName));
  const overallAverage = average(rows.map((row) => row.finalScore));

  return {
    rows,
    overallAverage,
    passedCount: rows.filter((row) => row.passed).length,
    overallPredicate: rows.length > 0 ? getPredicate(overallAverage, predicates) : null,
  };
}
