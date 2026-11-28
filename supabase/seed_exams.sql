-- =====================================================================
-- Contoh kuis & ujian online (aman dijalankan ulang).
-- =====================================================================

-- Kuis Matematika X IPA 1 (dibuat & disusun Budi Santoso), sudah terbit.
insert into public.online_assessments (
  id, kind, status, title, instructions, class_id, subject_id, author_id, created_by, assessment_type_id,
  academic_year, semester, start_at, end_at, duration_minutes, shuffle_questions, shuffle_options, max_violations, show_score
)
select
  '40000000-0000-0000-0000-000000000001', 'quiz', 'published', 'Kuis Persamaan Kuadrat',
  'Kerjakan secara mandiri. Jangan keluar dari halaman ujian.',
  '10000000-0000-0000-0000-000000000001', s.id,
  '00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000002', t.id,
  '2026/2027', 1, now() - interval '1 day', now() + interval '60 days', 30, true, true, 3, true
from public.subjects s, public.assessment_types t
where s.code = 'MTK' and t.code = 'KUIS'
on conflict (id) do nothing;

-- PTS Bahasa Indonesia (dibuat admin, soal disusun Siti Rahmawati), masih draft.
insert into public.online_assessments (
  id, kind, status, title, instructions, class_id, subject_id, author_id, created_by, assessment_type_id,
  academic_year, semester, start_at, end_at, duration_minutes, questions_per_attempt, max_violations, show_score
)
select
  '40000000-0000-0000-0000-000000000002', 'exam', 'draft', 'PAS Ganjil Bahasa Indonesia',
  'Ujian akhir semester. Pastikan baterai cukup dan koneksi stabil.',
  '10000000-0000-0000-0000-000000000001', s.id,
  '00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', t.id,
  '2026/2027', 1, '2026-12-07 07:30+07', '2026-12-07 12:00+07', 90, null, 2, false
from public.subjects s, public.assessment_types t
where s.code = 'BIN' and t.code = 'PAS'
on conflict (id) do nothing;

-- Soal kuis (5 jenis soal).
insert into public.questions (id, assessment_id, type, prompt, options, points, sort_order) values
  ('41000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'single_choice',
   'Akar-akar dari x² - 5x + 6 = 0 adalah ...',
   '[{"id":"A","text":"2 dan 3"},{"id":"B","text":"-2 dan -3"},{"id":"C","text":"1 dan 6"},{"id":"D","text":"-1 dan 6"}]', 2, 1),
  ('41000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000001', 'multiple_choice',
   'Manakah yang merupakan persamaan kuadrat? (pilih semua yang benar)',
   '[{"id":"A","text":"x² + 2x + 1 = 0"},{"id":"B","text":"2x + 3 = 0"},{"id":"C","text":"3x² = 12"},{"id":"D","text":"x³ - x = 0"}]', 2, 2),
  ('41000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000001', 'true_false',
   'Diskriminan D = b² - 4ac. Jika D < 0, persamaan kuadrat memiliki dua akar real berbeda.', '[]', 1, 3),
  ('41000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000001', 'short_answer',
   'Hasil kali akar-akar persamaan x² - 7x + 10 = 0 adalah ...', '[]', 1, 4),
  ('41000000-0000-0000-0000-000000000005', '40000000-0000-0000-0000-000000000001', 'essay',
   'Jelaskan langkah-langkah menyelesaikan persamaan kuadrat dengan cara melengkapkan kuadrat sempurna.', '[]', 4, 5)
on conflict (id) do nothing;

insert into public.question_keys (question_id, answer, explanation) values
  ('41000000-0000-0000-0000-000000000001', '["A"]', '(x-2)(x-3) = 0'),
  ('41000000-0000-0000-0000-000000000002', '["A","C"]', 'Pangkat tertinggi variabel harus 2.'),
  ('41000000-0000-0000-0000-000000000003', '["FALSE"]', 'D < 0 berarti akar imajiner.'),
  ('41000000-0000-0000-0000-000000000004', '["10","sepuluh"]', 'c/a = 10/1.'),
  ('41000000-0000-0000-0000-000000000005', '[]', 'Pindahkan konstanta, tambahkan (b/2a)², faktorkan, akarkan kedua ruas.')
on conflict (question_id) do nothing;
