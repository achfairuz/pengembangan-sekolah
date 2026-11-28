'use client';

import { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { ASSESSMENT_KIND_LABELS, formatDateTime, type OnlineAssessmentWithRelations } from '@sekolah/shared';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface ExamIntroProps {
  exam: OnlineAssessmentWithRelations;
  resuming: boolean;
  starting: boolean;
  onStart: () => void;
  onBack: () => void;
}

/** Layar aturan sebelum ujian dimulai. */
export function ExamIntro({ exam, resuming, starting, onStart, onBack }: ExamIntroProps) {
  const [agreed, setAgreed] = useState(false);

  return (
    <div className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-4 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <Badge tone={exam.kind === 'exam' ? 'danger' : 'info'}>{ASSESSMENT_KIND_LABELS[exam.kind]}</Badge>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{exam.title}</h1>
        <p className="text-sm text-slate-500">
          {exam.subject?.name} · {exam.class?.name}
        </p>

        <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-slate-500">Durasi</dt>
            <dd className="text-lg font-bold text-slate-900">{exam.duration_minutes} menit</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-slate-500">Batas akhir</dt>
            <dd className="font-semibold text-slate-900">{formatDateTime(exam.end_at)}</dd>
          </div>
        </dl>

        {exam.instructions && <p className="mt-4 whitespace-pre-line text-sm text-slate-700">{exam.instructions}</p>}

        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="flex items-center gap-2 font-semibold">
            <ShieldAlert className="size-4" /> Mode ujian terkunci
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Ujian berjalan dalam layar penuh. Jangan keluar dari layar penuh.</li>
            <li>Membuka tab/aplikasi lain atau meminimalkan jendela dicatat sebagai pelanggaran.</li>
            <li>
              Setelah <b>{exam.max_violations} pelanggaran</b>, jawaban otomatis dikumpulkan.
            </li>
            <li>Salin, tempel, dan klik kanan dinonaktifkan. Jawaban tersimpan otomatis.</li>
            <li>Waktu tetap berjalan walau halaman ditutup.</li>
          </ul>
        </div>

        <label className="mt-5 flex items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="mt-0.5 size-4 rounded border-slate-300" />
          Saya sudah membaca aturan dan akan mengerjakan dengan jujur.
        </label>

        <div className="mt-6 flex gap-3">
          <Button variant="secondary" onClick={onBack}>
            Kembali
          </Button>
          <Button className="flex-1" size="lg" disabled={!agreed} loading={starting} onClick={onStart}>
            {resuming ? 'Lanjutkan Ujian' : 'Mulai Ujian'}
          </Button>
        </div>
      </div>
    </div>
  );
}
