'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import {
  OPTION_IDS,
  QUESTION_TYPE_OPTIONS,
  TRUE_FALSE_OPTIONS,
  hasOptions,
  queryKeys,
  validateQuestion,
  type QuestionInput,
  type QuestionType,
  type QuestionWithKey,
} from '@sekolah/shared';
import { getApi, useSchoolMutation } from '@/hooks/use-school-query';
import { cn } from '@/lib/cn';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { SelectField, TextAreaField, TextField } from '@/components/ui/form-field';
import { Modal } from '@/components/ui/modal';

const emptyQuestion = (type: QuestionType = 'single_choice'): QuestionInput => ({
  type,
  prompt: '',
  options: hasOptions(type) ? OPTION_IDS.slice(0, 4).map((id) => ({ id, text: '' })) : [],
  points: 1,
  answer: [],
  explanation: '',
});

interface QuestionEditorModalProps {
  assessmentId: string;
  open: boolean;
  question: QuestionWithKey | null;
  onClose: () => void;
}

/** Tambah / ubah satu soal beserta kunci jawabannya. */
export function QuestionEditorModal({ assessmentId, open, question, onClose }: QuestionEditorModalProps) {
  const [form, setForm] = useState<QuestionInput>(emptyQuestion());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      question
        ? {
            type: question.type,
            prompt: question.prompt,
            options: question.options,
            points: question.points,
            answer: question.answer,
            explanation: question.explanation ?? '',
            sortOrder: question.sortOrder,
          }
        : emptyQuestion(),
    );
  }, [open, question]);

  const save = useSchoolMutation<QuestionInput>({
    mutationFn: (input) => getApi().exams.saveQuestion(assessmentId, input, question?.id),
    invalidate: [queryKeys.exams.questions(assessmentId)],
    successMessage: 'Soal disimpan.',
    onSuccess: onClose,
  });

  const changeType = (type: QuestionType) =>
    setForm((current) => ({
      ...current,
      type,
      answer: [],
      options: hasOptions(type) ? (current.options.length ? current.options : emptyQuestion(type).options) : [],
    }));

  const setOptionText = (id: string, text: string) =>
    setForm((current) => ({ ...current, options: current.options.map((option) => (option.id === id ? { ...option, text } : option)) }));

  const toggleKey = (id: string) =>
    setForm((current) => {
      if (current.type === 'single_choice' || current.type === 'true_false') return { ...current, answer: [id] };
      const answer = current.answer.includes(id) ? current.answer.filter((item) => item !== id) : [...current.answer, id].sort();
      return { ...current, answer };
    });

  const addOption = () =>
    setForm((current) => {
      const next = OPTION_IDS[current.options.length];
      return next ? { ...current, options: [...current.options, { id: next, text: '' }] } : current;
    });

  const removeLastOption = () =>
    setForm((current) => {
      const last = current.options.at(-1);
      if (!last || current.options.length <= 2) return current;
      return { ...current, options: current.options.slice(0, -1), answer: current.answer.filter((id) => id !== last.id) };
    });

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const problem = validateQuestion(form);
    setError(problem);
    if (!problem) save.mutate(form);
  };

  const choiceList = form.type === 'true_false' ? TRUE_FALSE_OPTIONS : form.options;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={question ? 'Ubah Soal' : 'Tambah Soal'}
      description="Kunci jawaban hanya terlihat oleh guru penyusun dan admin."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="question-form" loading={save.isPending}>
            Simpan Soal
          </Button>
        </>
      }
    >
      <form id="question-form" onSubmit={submit} className="space-y-4" noValidate>
        {error && <Alert>{error}</Alert>}
        <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
          <SelectField label="Jenis soal" value={form.type} onChange={(e) => changeType(e.target.value as QuestionType)} options={QUESTION_TYPE_OPTIONS} />
          <TextField label="Poin" type="number" min={0.5} step="0.5" value={form.points} onChange={(e) => setForm({ ...form, points: Number(e.target.value) })} />
        </div>
        <TextAreaField label="Pertanyaan" required rows={4} value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} />

        {(hasOptions(form.type) || form.type === 'true_false') && (
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium text-slate-700">
              {form.type === 'true_false' ? 'Kunci jawaban' : 'Pilihan jawaban'}{' '}
              <span className="font-normal text-slate-500">
                — klik huruf untuk menandai {form.type === 'multiple_choice' ? 'semua kunci yang benar' : 'kunci'}
              </span>
            </legend>
            {choiceList.map((option) => {
              const active = form.answer.includes(option.id);
              return (
                <div key={option.id} className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleKey(option.id)}
                    aria-pressed={active}
                    aria-label={`Tandai ${option.id} sebagai kunci`}
                    className={cn(
                      'flex h-10 min-w-10 items-center justify-center rounded-lg border px-2 text-sm font-bold transition',
                      active ? 'border-green-600 bg-green-600 text-white' : 'border-slate-300 text-slate-600 hover:bg-slate-50',
                    )}
                  >
                    {form.type === 'true_false' ? option.text : option.id}
                  </button>
                  {form.type !== 'true_false' && (
                    <input
                      value={option.text}
                      onChange={(e) => setOptionText(option.id, e.target.value)}
                      placeholder={`Pilihan ${option.id}`}
                      className="h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
                    />
                  )}
                </div>
              );
            })}
            {hasOptions(form.type) && (
              <div className="flex gap-2">
                <Button size="sm" variant="ghost" icon={<Plus className="size-4" />} onClick={addOption} disabled={form.options.length >= OPTION_IDS.length}>
                  Tambah pilihan
                </Button>
                <Button size="sm" variant="ghost" icon={<Trash2 className="size-4" />} onClick={removeLastOption} disabled={form.options.length <= 2}>
                  Hapus pilihan terakhir
                </Button>
              </div>
            )}
          </fieldset>
        )}

        {form.type === 'short_answer' && (
          <TextField
            label="Kunci jawaban"
            required
            value={form.answer.join(' | ')}
            onChange={(e) => setForm({ ...form, answer: e.target.value.split('|').map((item) => item.trim()) })}
            hint="Pisahkan jawaban alternatif dengan |, mis: 10 | sepuluh. Huruf besar/kecil & spasi berlebih diabaikan."
          />
        )}

        <TextAreaField
          label={form.type === 'essay' ? 'Pedoman penilaian (opsional)' : 'Pembahasan (opsional)'}
          rows={2}
          value={form.explanation}
          onChange={(e) => setForm({ ...form, explanation: e.target.value })}
          hint="Hanya terlihat guru & admin."
        />
      </form>
    </Modal>
  );
}
