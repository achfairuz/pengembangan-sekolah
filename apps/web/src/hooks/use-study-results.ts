'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { buildStudyResults, type AcademicPeriod } from '@sekolah/shared';
import { useSchoolQueries } from './use-school-query';

/** Nilai satu siswa dalam satu semester, sudah diolah menjadi KHS / nilai rapor. */
export function useStudyResults(studentId: string | null, period: AcademicPeriod) {
  const queries = useSchoolQueries();
  const grades = useQuery(queries.studentGrades(studentId, period));
  const subjects = useQuery(queries.subjects());
  const assessmentTypes = useQuery(queries.assessmentTypes());
  const predicates = useQuery(queries.gradePredicates());
  const all = [grades, subjects, assessmentTypes, predicates];

  const summary = useMemo(
    () => buildStudyResults(grades.data ?? [], subjects.data ?? [], assessmentTypes.data ?? [], predicates.data ?? []),
    [grades.data, subjects.data, assessmentTypes.data, predicates.data],
  );

  return {
    summary,
    assessmentTypes: assessmentTypes.data ?? [],
    predicates: predicates.data ?? [],
    isPending: all.some((query) => query.isPending),
    error: all.find((query) => query.error)?.error ?? null,
    refetch: () => Promise.all(all.map((query) => query.refetch())),
  };
}
