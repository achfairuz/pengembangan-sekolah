'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Check, FileUp, KeyRound, Plus, Printer } from 'lucide-react';
import {
  QUESTION_TYPE_LABELS,
  TRUE_FALSE_OPTIONS,
  describeKey,
  queryKeys,
  type OnlineAssessmentWithRelations,
  type QuestionWithKey,
} from '@sekolah/shared';
import { confirmAction, useCrudModal } from '@/hooks/use-crud-modal';
import { getApi, useSchoolMutation, useSchoolQueries } from '@/hooks/use-school-query';
import { cn } from '@/lib/cn';
import { AsyncContent, isEmptyArray } from '@/components/ui/async-content';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { RowActions } from '@/components/ui/data-table';
import { EmptyState } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/modal';
import { QuestionEditorModal } from './question-editor-modal';
import { QuestionImportModal } from './question-import-modal';

/** Lembar kunci jawaban siap cetak untuk guru. */
function AnswerKeySheet({ exam, questions, onClose, open }: { exam: OnlineAssessmentWithRelations; questions: QuestionWithKey[]; open: boolean; onClose: () => void }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Kunci Jawaban"
      description="Rahasia — hanya untuk guru."
      footer={
        <Button icon={<Printer className="size-4" />} onClick={() => window.print()}>
          Cetak
        </Button>
      }
    >
      <div className="print-area space-y-3 bg-white">
        <div className="border-b border-slate-300 pb-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">Kunci Jawaban · Rahasia</p>
          <p className="font-bold text-slate-900">{exam.title}</p>
          <p className="text-sm text-slate-500">
            {exam.class?.name} · {exam.subject?.name} · {questions.length} soal
          </p>
        </div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="w-10 py-1">No</th>
              <th className="py-1">Jenis</th>
              <th className="py-1">Kunci</th>
              <th className="w-14 py-1 text-right">Poin</th>
            </tr>
          </thead>
          <tbody>
            {questions.map((question, index) => (
              <tr key={question.id} className="border-t border-slate-200 align-top">
                <td className="py-1.5 font-semibold">{index + 1}</td>
                <td className="py-1.5 text-slate-600">{QUESTION_TYPE_LABELS[question.type]}</td>
                <td className="py-1.5 font-semibold text-slate-900">
                  {describeKey(question.type, question.answer)}
                  {question.explanation && <span className="block text-xs font-normal text-slate-500">{question.explanation}</span>}
                </td>
                <td className="py-1.5 text-right">{question.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Modal>
  );
}

function QuestionCard({ question, number, onEdit, onDelete }: { question: QuestionWithKey; number: number; onEdit: () => void; onDelete: () => void }) {
  const options = question.type === 'true_false' ? TRUE_FALSE_OPTIONS : question.options;
  return (
    <li className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className="flex size-7 items-center justify-center rounded-lg bg-primary-50 text-sm font-bold text-primary-700">{number}</span>
        <Badge tone="info">{QUESTION_TYPE_LABELS[question.type]}</Badge>
        <Badge>{question.points} poin</Badge>
        <div className="ml-auto">
          <RowActions label={`soal ${number}`} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
      <p className="whitespace-pre-line text-sm text-slate-900">{question.prompt}</p>
      {options.length > 0 && (
        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
          {options.map((option) => {
            const correct = question.answer.includes(option.id);
            return (
              <li
                key={option.id}
                className={cn('flex items-start gap-2 rounded-lg border px-3 py-2 text-sm', correct ? 'border-green-300 bg-green-50 text-green-900' : 'border-slate-100 text-slate-600')}
              >
                <span className="font-semibold">{question.type === 'true_false' ? '' : `${option.id}.`}</span>
                <span className="flex-1">{option.text}</span>
                {correct && <Check className="size-4 text-green-700" aria-label="Kunci" />}
              </li>
            );
          })}
        </ul>
      )}
      {(question.type === 'short_answer' || question.type === 'essay') && (
        <p className="mt-3 rounded-lg bg-green-50 px-3 py-2 text-sm text-green-900">
          <span className="font-semibold">Kunci: </span>
          {describeKey(question.type, question.answer)}
        </p>
      )}
      {question.explanation && <p className="mt-2 text-xs text-slate-500">Pembahasan: {question.explanation}</p>}
    </li>
  );
}

export function QuestionsPanel({ exam }: { exam: OnlineAssessmentWithRelations }) {
  const queries = useSchoolQueries();
  const questions = useQuery(queries.examQuestions(exam.id));
  const editor = useCrudModal<QuestionWithKey>();
  const [importOpen, setImportOpen] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);

  const remove = useSchoolMutation<string>({
    mutationFn: (id) => getApi().exams.removeQuestion(id),
    invalidate: [queryKeys.exams.questions(exam.id)],
    successMessage: 'Soal dihapus.',
  });

  const list = questions.data ?? [];
  const totalPoints = list.reduce((sum, question) => sum + question.points, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <p className="mr-auto text-sm text-slate-600">
          <span className="font-semibold text-slate-900">{list.length} soal</span> · total {totalPoints} poin
          {exam.questions_per_attempt ? ` · tiap siswa mendapat ${exam.questions_per_attempt} soal acak` : ''}
        </p>
        <Button variant="secondary" size="sm" icon={<KeyRound className="size-4" />} onClick={() => setKeyOpen(true)} disabled={list.length === 0}>
          Kunci Jawaban
        </Button>
        <Button variant="secondary" size="sm" icon={<FileUp className="size-4" />} onClick={() => setImportOpen(true)}>
          Import CSV / Excel
        </Button>
        <Button size="sm" icon={<Plus className="size-4" />} onClick={editor.openCreate}>
          Tambah Soal
        </Button>
      </div>

      {exam.status === 'published' && list.length > 0 && (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Ujian sudah terbit. Mengubah soal saat siswa sedang mengerjakan dapat memengaruhi penilaian.
        </p>
      )}

      <AsyncContent
        query={questions}
        isEmpty={isEmptyArray}
        empty={<EmptyState title="Belum ada soal" description="Tambahkan soal satu per satu atau import dari CSV / Excel." />}
      >
        {(items) => (
          <ol className="space-y-3">
            {items.map((question, index) => (
              <QuestionCard
                key={question.id}
                question={question}
                number={index + 1}
                onEdit={() => editor.openEdit(question)}
                onDelete={() => confirmAction(`Hapus soal nomor ${index + 1}?`) && remove.mutate(question.id)}
              />
            ))}
          </ol>
        )}
      </AsyncContent>

      <QuestionEditorModal assessmentId={exam.id} open={editor.open} question={editor.editing} onClose={editor.close} />
      <QuestionImportModal assessmentId={exam.id} open={importOpen} onClose={() => setImportOpen(false)} />
      <AnswerKeySheet exam={exam} questions={list} open={keyOpen} onClose={() => setKeyOpen(false)} />
    </div>
  );
}
