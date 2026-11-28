import type { SchoolClient } from '../client';
import type { Json } from '../types/database';
import type {
  AssessmentFilter,
  AssessmentStatus,
  AttemptAnswerReview,
  AttemptQuestion,
  ExamAttempt,
  ExamAttemptWithStudent,
  OnlineAssessment,
  OnlineAssessmentInput,
  OnlineAssessmentWithRelations,
  QuestionInput,
  QuestionWithKey,
  ViolationResult,
} from '../types/domain';
import { toOptions, toStringArray } from '../lib/exam';
import { AppError, assertOk, unwrap, unwrapMaybe } from '../lib/errors';

const ASSESSMENT_SELECT =
  '*, class:classes!online_assessments_class_id_fkey(id, name), subject:subjects!online_assessments_subject_id_fkey(id, name, code), author:profiles!online_assessments_author_id_fkey(id, full_name)';
const ATTEMPT_SELECT = '*, student:profiles!exam_attempts_student_id_fkey(id, full_name, identity_number)';

const toAssessmentRow = (input: OnlineAssessmentInput) => ({
  kind: input.kind,
  status: input.status,
  title: input.title.trim(),
  instructions: input.instructions?.trim() || null,
  class_id: input.classId,
  subject_id: input.subjectId,
  author_id: input.authorId || null,
  assessment_type_id: input.assessmentTypeId || null,
  academic_year: input.academicYear,
  semester: input.semester,
  start_at: input.startAt,
  end_at: input.endAt,
  duration_minutes: input.durationMinutes,
  questions_per_attempt: input.questionsPerAttempt || null,
  shuffle_questions: input.shuffleQuestions,
  shuffle_options: input.shuffleOptions,
  max_violations: input.maxViolations,
  show_score: input.showScore,
});

const toQuestionRow = (assessmentId: string, input: QuestionInput, sortOrder: number) => ({
  assessment_id: assessmentId,
  type: input.type,
  prompt: input.prompt.trim(),
  options: input.options.filter((option) => option.text.trim() !== '').map((option) => ({ id: option.id, text: option.text.trim() })),
  points: input.points,
  sort_order: input.sortOrder ?? sortOrder,
});

const toKeyRow = (questionId: string, input: QuestionInput) => ({
  question_id: questionId,
  answer: input.answer.map((item) => item.trim()).filter(Boolean),
  explanation: input.explanation?.trim() || null,
});

export function createExamService(db: SchoolClient) {
  /** Soal + kunci (hanya bisa dibaca admin / pembuat / penyusun soal — dijaga RLS). */
  async function listQuestions(assessmentId: string): Promise<QuestionWithKey[]> {
    const questions = unwrap(
      await db.from('questions').select('*').eq('assessment_id', assessmentId).order('sort_order').order('created_at'),
    );
    if (questions.length === 0) return [];
    const keys = unwrap(await db.from('question_keys').select('*').in('question_id', questions.map((question) => question.id)));
    const keyById = new Map(keys.map((key) => [key.question_id, key]));

    return questions.map((question) => ({
      id: question.id,
      assessmentId: question.assessment_id,
      type: question.type,
      prompt: question.prompt,
      options: toOptions(question.options),
      points: Number(question.points),
      sortOrder: question.sort_order,
      answer: toStringArray(keyById.get(question.id)?.answer),
      explanation: keyById.get(question.id)?.explanation ?? null,
    }));
  }

  return {
    // ----- Ujian / kuis -----
    async listAssessments(filter: AssessmentFilter = {}): Promise<OnlineAssessmentWithRelations[]> {
      let query = db.from('online_assessments').select(ASSESSMENT_SELECT);
      if (filter.classId) query = query.eq('class_id', filter.classId);
      if (filter.teacherId) query = query.or(`author_id.eq.${filter.teacherId},created_by.eq.${filter.teacherId}`);
      return unwrap(await query.order('start_at', { ascending: false }));
    },

    async getAssessment(id: string): Promise<OnlineAssessmentWithRelations> {
      return unwrap(await db.from('online_assessments').select(ASSESSMENT_SELECT).eq('id', id).single());
    },

    async createAssessment(input: OnlineAssessmentInput, createdBy: string): Promise<string> {
      const row = unwrap(
        await db
          .from('online_assessments')
          .insert({ ...toAssessmentRow(input), created_by: createdBy, author_id: input.authorId || createdBy })
          .select('id')
          .single(),
      );
      return row.id;
    },

    async updateAssessment(id: string, input: OnlineAssessmentInput): Promise<void> {
      assertOk(await db.from('online_assessments').update(toAssessmentRow(input)).eq('id', id));
    },

    async setStatus(id: string, status: AssessmentStatus): Promise<void> {
      assertOk(await db.from('online_assessments').update({ status }).eq('id', id));
    },

    async removeAssessment(id: string): Promise<void> {
      assertOk(await db.from('online_assessments').delete().eq('id', id));
    },

    // ----- Soal & kunci jawaban -----
    listQuestions,

    async saveQuestion(assessmentId: string, input: QuestionInput, questionId?: string): Promise<void> {
      let id = questionId;
      if (id) {
        assertOk(await db.from('questions').update(toQuestionRow(assessmentId, input, input.sortOrder ?? 0)).eq('id', id));
      } else {
        const existing = unwrap(await db.from('questions').select('id').eq('assessment_id', assessmentId));
        id = unwrap(await db.from('questions').insert(toQuestionRow(assessmentId, input, existing.length + 1)).select('id').single()).id;
      }
      assertOk(await db.from('question_keys').upsert(toKeyRow(id, input)));
    },

    /** Simpan banyak soal sekaligus (hasil import CSV / Excel). */
    async importQuestions(assessmentId: string, inputs: QuestionInput[]): Promise<number> {
      if (inputs.length === 0) return 0;
      const existing = unwrap(await db.from('questions').select('id').eq('assessment_id', assessmentId));
      const inserted = unwrap(
        await db
          .from('questions')
          .insert(inputs.map((input, index) => toQuestionRow(assessmentId, input, existing.length + index + 1)))
          .select('id, sort_order'),
      );
      // Urutan hasil insert dicocokkan lewat sort_order agar kunci tidak tertukar.
      const bySort = new Map(inserted.map((row) => [row.sort_order, row.id]));
      const keys = inputs.map((input, index) => {
        const id = bySort.get(existing.length + index + 1);
        if (!id) throw new AppError('Gagal mencocokkan kunci jawaban hasil import.');
        return toKeyRow(id, input);
      });
      assertOk(await db.from('question_keys').insert(keys));
      return inserted.length;
    },

    async removeQuestion(id: string): Promise<void> {
      assertOk(await db.from('questions').delete().eq('id', id));
    },

    // ----- Pengerjaan siswa (semua lewat RPC) -----
    async listMyAttempts(studentId: string): Promise<ExamAttempt[]> {
      return unwrap(await db.from('exam_attempts').select('*').eq('student_id', studentId));
    },

    async getMyAttempt(assessmentId: string, studentId: string): Promise<ExamAttempt | null> {
      return unwrapMaybe(
        await db.from('exam_attempts').select('*').eq('assessment_id', assessmentId).eq('student_id', studentId).maybeSingle(),
      );
    },

    async startAttempt(assessmentId: string): Promise<ExamAttempt> {
      return unwrap(await db.rpc('start_exam', { p_assessment_id: assessmentId }));
    },

    async getAttemptQuestions(attemptId: string): Promise<AttemptQuestion[]> {
      const rows = unwrap(await db.rpc('get_attempt_questions', { p_attempt_id: attemptId }));
      return rows.map((row) => ({
        no: row.question_no,
        id: row.question_id,
        type: row.question_type,
        prompt: row.prompt,
        options: toOptions(row.options),
        points: Number(row.points),
        answer: toStringArray(row.answer),
      }));
    },

    async saveAnswer(attemptId: string, questionId: string, answer: string[]): Promise<void> {
      assertOk(await db.rpc('save_answer', { p_attempt_id: attemptId, p_question_id: questionId, p_answer: answer as Json }));
    },

    async recordViolation(attemptId: string, reason: string): Promise<ViolationResult> {
      const result = unwrap(await db.rpc('record_violation', { p_attempt_id: attemptId, p_reason: reason }));
      const value = result as { violations?: number; max?: number; submitted?: boolean };
      return { violations: value.violations ?? 0, max: value.max ?? 0, submitted: Boolean(value.submitted) };
    },

    async submitAttempt(attemptId: string): Promise<ExamAttempt> {
      return unwrap(await db.rpc('submit_exam', { p_attempt_id: attemptId }));
    },

    // ----- Hasil & koreksi (guru / admin) -----
    async listAttempts(assessmentId: string): Promise<ExamAttemptWithStudent[]> {
      // Tutup dulu sesi yang waktunya habis tetapi belum dikumpulkan.
      assertOk(await db.rpc('close_expired_attempts', { p_assessment_id: assessmentId }));
      return unwrap(await db.from('exam_attempts').select(ATTEMPT_SELECT).eq('assessment_id', assessmentId).order('submitted_at'));
    },

    async getAttemptReview(attempt: ExamAttempt): Promise<AttemptAnswerReview[]> {
      const [questions, answers] = await Promise.all([
        listQuestions(attempt.assessment_id),
        db.from('attempt_answers').select('*').eq('attempt_id', attempt.id),
      ]);
      const questionById = new Map(questions.map((question) => [question.id, question]));
      const answerById = new Map(unwrap(answers).map((answer) => [answer.question_id, answer]));

      return attempt.question_ids.flatMap((questionId) => {
        const question = questionById.get(questionId);
        if (!question) return [];
        const answer = answerById.get(questionId);
        return [
          {
            question,
            answer: toStringArray(answer?.answer),
            isCorrect: answer?.is_correct ?? null,
            pointsAwarded: answer?.points_awarded === null || answer?.points_awarded === undefined ? null : Number(answer.points_awarded),
          },
        ];
      });
    },

    async gradeEssay(attemptId: string, questionId: string, points: number): Promise<void> {
      assertOk(await db.rpc('grade_essay', { p_attempt_id: attemptId, p_question_id: questionId, p_points: points }));
    },

    /** Hapus sesi agar siswa bisa mengulang (mis. terputus karena kendala teknis). */
    async resetAttempt(attemptId: string): Promise<void> {
      assertOk(await db.from('exam_attempts').delete().eq('id', attemptId));
    },

    /** Kirim nilai sesi yang sudah selesai dinilai ke tabel nilai (KHS & rapor). */
    async publishToGrades(assessment: OnlineAssessment, attempts: ExamAttempt[], teacherId: string): Promise<number> {
      const assessmentTypeId = assessment.assessment_type_id;
      if (!assessmentTypeId) throw new AppError('Atur jenis penilaian (mis. Kuis/PTS) pada ujian ini terlebih dahulu.');
      const ready = attempts.filter((attempt) => attempt.status === 'submitted' && !attempt.needs_review && attempt.score !== null);
      if (ready.length === 0) return 0;
      assertOk(
        await db.from('grades').upsert(
          ready.map((attempt) => ({
            student_id: attempt.student_id,
            subject_id: assessment.subject_id,
            assessment_type_id: assessmentTypeId,
            online_assessment_id: assessment.id,
            score: Number(attempt.score),
            semester: assessment.semester,
            academic_year: assessment.academic_year,
            description: assessment.title,
            teacher_id: teacherId,
          })),
          { onConflict: 'student_id,online_assessment_id' },
        ),
      );
      return ready.length;
    },
  };
}

export type ExamService = ReturnType<typeof createExamService>;
