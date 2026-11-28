'use client';

import { TRUE_FALSE_OPTIONS, type AttemptQuestion } from '@sekolah/shared';
import { cn } from '@/lib/cn';

interface QuestionAnswerProps {
  question: AttemptQuestion;
  value: string[];
  onChange: (value: string[]) => void;
}

/** Input jawaban sesuai jenis soal. */
export function QuestionAnswer({ question, value, onChange }: QuestionAnswerProps) {
  if (question.type === 'short_answer') {
    return (
      <input
        value={value[0] ?? ''}
        onChange={(event) => onChange([event.target.value])}
        placeholder="Ketik jawaban singkat..."
        autoComplete="off"
        spellCheck={false}
        className="h-12 w-full rounded-xl border border-slate-300 px-4 text-base focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
      />
    );
  }

  if (question.type === 'essay') {
    return (
      <textarea
        value={value[0] ?? ''}
        onChange={(event) => onChange([event.target.value])}
        placeholder="Tulis jawaban uraian..."
        rows={8}
        spellCheck={false}
        className="w-full rounded-xl border border-slate-300 p-4 text-base focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
      />
    );
  }

  const multiple = question.type === 'multiple_choice';
  const options = question.type === 'true_false' ? TRUE_FALSE_OPTIONS : question.options;
  // Huruf ditampilkan berurutan (A, B, C...) walau opsi sudah diacak, agar tidak membingungkan.
  const displayLetter = (index: number) => String.fromCharCode(65 + index);

  const toggle = (id: string) => {
    if (!multiple) return onChange([id]);
    onChange(value.includes(id) ? value.filter((item) => item !== id) : [...value, id]);
  };

  return (
    <div role={multiple ? 'group' : 'radiogroup'} className="space-y-2">
      {multiple && <p className="text-sm text-slate-500">Pilih semua jawaban yang benar.</p>}
      {options.map((option, index) => {
        const selected = value.includes(option.id);
        return (
          <button
            key={option.id}
            type="button"
            role={multiple ? 'checkbox' : 'radio'}
            aria-checked={selected}
            onClick={() => toggle(option.id)}
            className={cn(
              'flex w-full items-start gap-3 rounded-xl border-2 p-4 text-left transition',
              selected ? 'border-primary-600 bg-primary-50' : 'border-slate-200 bg-white hover:border-primary-200',
            )}
          >
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center font-bold',
                multiple ? 'rounded-md' : 'rounded-full',
                selected ? 'bg-primary-700 text-white' : 'bg-slate-100 text-slate-600',
              )}
            >
              {question.type === 'true_false' ? (option.id === 'TRUE' ? 'B' : 'S') : displayLetter(index)}
            </span>
            <span className="pt-1 text-base text-slate-900">{option.text}</span>
          </button>
        );
      })}
    </div>
  );
}
