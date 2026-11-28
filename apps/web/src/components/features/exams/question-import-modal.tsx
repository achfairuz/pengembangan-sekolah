'use client';

import { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import {
  MAX_IMPORT_ROWS,
  QUESTION_IMPORT_COLUMNS,
  QUESTION_TYPE_LABELS,
  buildQuestionTemplateRows,
  getErrorMessage,
  parseDelimitedText,
  parseQuestionRows,
  queryKeys,
  type ImportError,
  type QuestionInput,
} from '@sekolah/shared';
import { getApi, useSchoolMutation } from '@/hooks/use-school-query';
import { SPREADSHEET_ACCEPT, downloadCsv, downloadXlsx, readSpreadsheet } from '@/lib/spreadsheet';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chip-group';
import { Alert } from '@/components/ui/feedback';
import { Modal } from '@/components/ui/modal';

type Source = 'file' | 'paste';

/** Import soal dari CSV / Excel / tempel dari spreadsheet, lengkap dengan aturan & template. */
export function QuestionImportModal({ assessmentId, open, onClose }: { assessmentId: string; open: boolean; onClose: () => void }) {
  const [source, setSource] = useState<Source>('file');
  const [pasted, setPasted] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [parsed, setParsed] = useState<{ questions: QuestionInput[]; errors: ImportError[] } | null>(null);
  const [readError, setReadError] = useState<string | null>(null);

  const reset = () => {
    setParsed(null);
    setPasted('');
    setFileName(null);
    setReadError(null);
  };

  const close = () => {
    reset();
    onClose();
  };

  const save = useSchoolMutation<QuestionInput[]>({
    mutationFn: (questions) => getApi().exams.importQuestions(assessmentId, questions),
    invalidate: [queryKeys.exams.questions(assessmentId)],
    successMessage: 'Soal berhasil diimport.',
    onSuccess: close,
  });

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setReadError(null);
    setFileName(file.name);
    try {
      setParsed(parseQuestionRows(await readSpreadsheet(file)));
    } catch (error) {
      setParsed(null);
      setReadError(getErrorMessage(error, 'File tidak dapat dibaca.'));
    }
  };

  const countByType = parsed
    ? Object.entries(
        parsed.questions.reduce<Record<string, number>>((acc, question) => {
          acc[question.type] = (acc[question.type] ?? 0) + 1;
          return acc;
        }, {}),
      )
    : [];

  return (
    <Modal
      open={open}
      onClose={close}
      title="Import Soal"
      description="Dari file Excel (.xlsx), CSV, atau tempel langsung dari Excel / Google Sheets."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Batal
          </Button>
          <Button
            onClick={() => parsed && save.mutate(parsed.questions)}
            loading={save.isPending}
            disabled={!parsed || parsed.questions.length === 0 || parsed.errors.length > 0}
          >
            Import {parsed?.questions.length ?? 0} soal
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        <section className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <FileSpreadsheet className="size-4 text-green-700" /> Ketentuan file
          </h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-600">
            <li>Baris pertama wajib berisi nama kolom (header) persis seperti di bawah. Urutan kolom bebas.</li>
            <li>Excel: data diambil dari sheet pertama. CSV boleh dipisah koma (,) atau titik koma (;), encoding UTF-8.</li>
            <li>Maksimal {MAX_IMPORT_ROWS} soal per import. Semua baris harus valid sebelum bisa diimport.</li>
          </ul>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="text-left text-slate-500">
                <tr>
                  <th className="py-1 pr-3 font-semibold">Kolom</th>
                  <th className="py-1 pr-3 font-semibold">Wajib</th>
                  <th className="py-1 font-semibold">Isi</th>
                </tr>
              </thead>
              <tbody className="text-slate-700">
                {QUESTION_IMPORT_COLUMNS.map((column) => (
                  <tr key={column.key} className="border-t border-slate-200">
                    <td className="py-1 pr-3 font-mono font-semibold">{column.key}</td>
                    <td className="py-1 pr-3">{column.required ? 'Ya' : '-'}</td>
                    <td className="py-1">{column.description}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" icon={<Download className="size-4" />} onClick={() => downloadXlsx(buildQuestionTemplateRows(), 'template-soal.xlsx', 'Soal')}>
              Template Excel
            </Button>
            <Button size="sm" variant="secondary" icon={<Download className="size-4" />} onClick={() => downloadCsv(buildQuestionTemplateRows(), 'template-soal.csv')}>
              Template CSV
            </Button>
          </div>
        </section>

        <ChipGroup
          label="Sumber"
          value={source}
          onChange={(value) => {
            setSource(value);
            reset();
          }}
          options={[
            { value: 'file', label: 'Upload file' },
            { value: 'paste', label: 'Tempel dari spreadsheet' },
          ]}
        />

        {source === 'file' ? (
          <label className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-slate-300 p-6 text-center hover:border-primary-300 hover:bg-primary-50/40">
            <Upload className="size-6 text-slate-400" />
            <span className="text-sm font-medium text-slate-700">{fileName ?? 'Pilih file .xlsx atau .csv'}</span>
            <span className="text-xs text-slate-500">Klik untuk memilih file</span>
            <input type="file" accept={SPREADSHEET_ACCEPT} className="sr-only" onChange={(e) => void handleFile(e.target.files?.[0])} />
          </label>
        ) : (
          <div className="space-y-2">
            <textarea
              value={pasted}
              onChange={(e) => setPasted(e.target.value)}
              rows={6}
              placeholder="Blok sel di Excel/Google Sheets (termasuk baris header), salin (Ctrl+C), lalu tempel di sini (Ctrl+V)."
              className="w-full rounded-lg border border-slate-300 p-3 font-mono text-xs focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-100"
            />
            <Button size="sm" variant="secondary" onClick={() => setParsed(parseQuestionRows(parseDelimitedText(pasted)))} disabled={!pasted.trim()}>
              Periksa data
            </Button>
          </div>
        )}

        {readError && <Alert>{readError}</Alert>}

        {parsed && (
          <section className="space-y-2">
            {parsed.errors.length === 0 ? (
              <div className="flex items-start gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                <div>
                  {parsed.questions.length} soal siap diimport.
                  <div className="mt-1 flex flex-wrap gap-1">
                    {countByType.map(([type, count]) => (
                      <Badge key={type} tone="success">
                        {QUESTION_TYPE_LABELS[type as keyof typeof QUESTION_TYPE_LABELS]}: {count}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <Alert>
                <p className="font-semibold">{parsed.errors.length} baris perlu diperbaiki:</p>
                <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-5">
                  {parsed.errors.map((item) => (
                    <li key={`${item.row}-${item.message}`}>
                      Baris {item.row}: {item.message}
                    </li>
                  ))}
                </ul>
              </Alert>
            )}
          </section>
        )}
      </div>
    </Modal>
  );
}
