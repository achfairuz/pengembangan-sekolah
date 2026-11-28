import type { QuestionInput, QuestionOption, QuestionType } from '../types/domain';
import { OPTION_IDS, hasOptions } from './exam';

/**
 * Format import soal (CSV / Excel / tempel dari spreadsheet).
 * Baris pertama WAJIB header dengan nama kolom di bawah (huruf besar/kecil bebas).
 */
export const QUESTION_IMPORT_COLUMNS = [
  { key: 'tipe', required: true, description: 'Jenis soal: PG, PGK, BS, ISIAN, atau ESAI' },
  { key: 'pertanyaan', required: true, description: 'Teks soal' },
  { key: 'opsi_a', required: false, description: 'Pilihan A (wajib untuk PG/PGK)' },
  { key: 'opsi_b', required: false, description: 'Pilihan B (wajib untuk PG/PGK)' },
  { key: 'opsi_c', required: false, description: 'Pilihan C (opsional)' },
  { key: 'opsi_d', required: false, description: 'Pilihan D (opsional)' },
  { key: 'opsi_e', required: false, description: 'Pilihan E (opsional)' },
  { key: 'kunci', required: false, description: 'PG: A · PGK: A,C · BS: BENAR/SALAH · ISIAN: jawaban (alternatif dipisah |) · ESAI: kosong' },
  { key: 'poin', required: false, description: 'Bobot poin soal, angka > 0 (default 1)' },
  { key: 'pembahasan', required: false, description: 'Pembahasan / pedoman penilaian (opsional, hanya terlihat guru)' },
] as const;

export const QUESTION_TYPE_CODES: Record<string, QuestionType> = {
  PG: 'single_choice',
  PGK: 'multiple_choice',
  BS: 'true_false',
  ISIAN: 'short_answer',
  ESAI: 'essay',
};

export const QUESTION_TYPE_TO_CODE: Record<QuestionType, string> = {
  single_choice: 'PG',
  multiple_choice: 'PGK',
  true_false: 'BS',
  short_answer: 'ISIAN',
  essay: 'ESAI',
};

export const MAX_IMPORT_ROWS = 300;

const TRUE_WORDS = ['BENAR', 'TRUE', 'B', 'YA', 'Y'];
const FALSE_WORDS = ['SALAH', 'FALSE', 'S', 'TIDAK', 'T'];

/**
 * Parser teks berpemisah (CSV / TSV). Mendukung tanda kutip dan baris baru di dalam sel.
 * Pemisah dideteksi otomatis dari baris header: tab (tempel dari Excel), titik koma
 * (CSV Excel berbahasa Indonesia), atau koma.
 */
export function parseDelimitedText(text: string): string[][] {
  const content = text.replace(/^﻿/, '');
  const header = content.split(/\r?\n/, 1)[0] ?? '';
  const delimiter = header.includes('\t') ? '\t' : header.split(';').length > header.split(',').length ? ';' : ',';

  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    if (inQuotes) {
      if (char === '"' && content[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        cell += char;
      }
    } else if (char === '"' && cell === '') {
      inQuotes = true;
    } else if (char === delimiter) {
      row.push(cell);
      cell = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && content[index + 1] === '\n') index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += char;
    }
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((cells) => cells.some((value) => value.trim() !== ''));
}

export interface ImportError {
  /** Nomor baris di file (header = baris 1). */
  row: number;
  message: string;
}

/** Validasi satu soal — dipakai import dan form manual. Mengembalikan pesan error atau null. */
export function validateQuestion(input: QuestionInput): string | null {
  if (input.prompt.trim() === '') return 'Pertanyaan wajib diisi.';
  if (!Number.isFinite(input.points) || input.points <= 0) return 'Poin harus angka lebih dari 0.';

  if (hasOptions(input.type)) {
    const filled = input.options.filter((option) => option.text.trim() !== '');
    if (filled.length < 2) return 'Minimal 2 pilihan jawaban.';
    const ids = new Set(filled.map((option) => option.id));
    if (input.answer.length === 0) return 'Kunci jawaban wajib diisi.';
    if (input.answer.some((id) => !ids.has(id))) return 'Kunci jawaban harus merujuk ke pilihan yang terisi.';
    if (input.type === 'single_choice' && input.answer.length !== 1) return 'Pilihan ganda hanya boleh 1 kunci jawaban.';
  }
  if (input.type === 'true_false' && !['TRUE', 'FALSE'].includes(input.answer[0] ?? '')) return 'Kunci harus BENAR atau SALAH.';
  if (input.type === 'short_answer' && input.answer.every((item) => item.trim() === '')) return 'Kunci isian wajib diisi.';
  return null;
}

function parseKey(type: QuestionType, raw: string): string[] {
  const value = raw.trim();
  switch (type) {
    case 'single_choice':
      return value ? [value.toUpperCase()] : [];
    case 'multiple_choice':
      return value
        .split(/[,;\s]+/)
        .map((item) => item.trim().toUpperCase())
        .filter(Boolean);
    case 'true_false': {
      const upper = value.toUpperCase();
      if (TRUE_WORDS.includes(upper)) return ['TRUE'];
      if (FALSE_WORDS.includes(upper)) return ['FALSE'];
      return [];
    }
    case 'short_answer':
      return value
        .split('|')
        .map((item) => item.trim())
        .filter(Boolean);
    case 'essay':
      return [];
  }
}

/** Ubah baris spreadsheet (termasuk header) menjadi daftar soal + daftar error per baris. */
export function parseQuestionRows(rows: string[][]): { questions: QuestionInput[]; errors: ImportError[] } {
  const errors: ImportError[] = [];
  const [header, ...body] = rows;
  if (!header) return { questions: [], errors: [{ row: 1, message: 'File kosong.' }] };

  const columnIndex = new Map(header.map((name, index) => [name.trim().toLowerCase(), index]));
  const missing = QUESTION_IMPORT_COLUMNS.filter((column) => column.required && !columnIndex.has(column.key));
  if (missing.length > 0) {
    return {
      questions: [],
      errors: [{ row: 1, message: `Kolom wajib tidak ditemukan: ${missing.map((column) => column.key).join(', ')}. Gunakan template.` }],
    };
  }
  if (body.length > MAX_IMPORT_ROWS) {
    return { questions: [], errors: [{ row: 1, message: `Maksimal ${MAX_IMPORT_ROWS} soal per import.` }] };
  }

  const get = (cells: string[], key: string) => {
    const index = columnIndex.get(key);
    return index === undefined ? '' : (cells[index] ?? '').trim();
  };

  const questions: QuestionInput[] = [];
  body.forEach((cells, index) => {
    const rowNumber = index + 2;
    const code = get(cells, 'tipe').toUpperCase();
    const type = QUESTION_TYPE_CODES[code];
    if (!type) {
      errors.push({ row: rowNumber, message: `Tipe "${code || '(kosong)'}" tidak dikenal. Gunakan PG, PGK, BS, ISIAN, atau ESAI.` });
      return;
    }

    const options: QuestionOption[] = hasOptions(type)
      ? OPTION_IDS.map((id) => ({ id, text: get(cells, `opsi_${id.toLowerCase()}`) })).filter((option) => option.text !== '')
      : [];
    const pointsRaw = get(cells, 'poin').replace(',', '.');
    const question: QuestionInput = {
      type,
      prompt: get(cells, 'pertanyaan'),
      options,
      points: pointsRaw === '' ? 1 : Number(pointsRaw),
      answer: parseKey(type, get(cells, 'kunci')),
      explanation: get(cells, 'pembahasan') || undefined,
    };

    const problem = validateQuestion(question);
    if (problem) errors.push({ row: rowNumber, message: problem });
    else questions.push(question);
  });

  return { questions, errors };
}

/** Isi template import: header + contoh tiap jenis soal. */
export function buildQuestionTemplateRows(): string[][] {
  return [
    QUESTION_IMPORT_COLUMNS.map((column) => column.key),
    ['PG', 'Ibu kota Indonesia adalah ...', 'Bandung', 'Jakarta', 'Surabaya', 'Medan', '', 'B', '1', 'Jakarta adalah ibu kota.'],
    ['PGK', 'Manakah yang termasuk bilangan prima?', '2', '4', '5', '9', '', 'A,C', '2', ''],
    ['BS', 'Matahari terbit dari arah barat.', '', '', '', '', '', 'SALAH', '1', ''],
    ['ISIAN', 'Hasil dari 7 x 8 adalah ...', '', '', '', '', '', '56|lima puluh enam', '1', ''],
    ['ESAI', 'Jelaskan proses fotosintesis secara singkat.', '', '', '', '', '', '', '5', 'Skor penuh bila menyebut cahaya, klorofil, CO2, air, glukosa.'],
  ];
}

/** Ubah baris menjadi teks CSV (sel dikutip bila perlu). */
export function toCsv(rows: string[][], delimiter = ','): string {
  const escape = (value: string) => (/[",;\n\r\t]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
  return rows.map((cells) => cells.map(escape).join(delimiter)).join('\r\n');
}
