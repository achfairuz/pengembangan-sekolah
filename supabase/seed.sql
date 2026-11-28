-- =====================================================================
-- Data contoh untuk pengembangan lokal (dijalankan oleh `npm run db:reset`)
-- Semua akun memakai kata sandi: password123
-- =====================================================================

-- ---------- Akun ----------
do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('00000000-0000-0000-0000-000000000001'::uuid, 'admin@sekolah.test', 'Administrator Sekolah', 'admin'),
      ('00000000-0000-0000-0000-000000000002'::uuid, 'guru@sekolah.test',  'Budi Santoso, S.Pd.',   'teacher'),
      ('00000000-0000-0000-0000-000000000003'::uuid, 'guru2@sekolah.test', 'Siti Rahmawati, S.Pd.', 'teacher'),
      ('00000000-0000-0000-0000-000000000004'::uuid, 'siswa@sekolah.test', 'Andi Pratama',          'student'),
      ('00000000-0000-0000-0000-000000000005'::uuid, 'siswa2@sekolah.test','Rina Kartika',          'student'),
      ('00000000-0000-0000-0000-000000000006'::uuid, 'siswa3@sekolah.test','Dimas Saputra',         'student'),
      ('00000000-0000-0000-0000-000000000007'::uuid, 'ortu@sekolah.test',  'Hendra Pratama',        'parent')
    ) as t(id, email, full_name, role)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
      extensions.crypt('password123', extensions.gen_salt('bf')), now(),
      jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'role', u.role),
      jsonb_build_object('full_name', u.full_name),
      now(), now(), '', '', '', ''
    );

    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), u.id, u.id::text,
      jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
      'email', now(), now(), now()
    );
  end loop;
end;
$$;

-- ---------- Pengaturan sekolah ----------
insert into public.school_settings (app_name, school_name, address, phone, email, academic_year, semester) values
  ('Sekolahku', 'SMA Negeri Contoh', 'Jl. Pendidikan No. 1', '021-1234567', 'info@sekolah.test', '2026/2027', 1);

-- ---------- Kelas & mapel ----------
insert into public.classes (id, name, grade_level, academic_year, homeroom_teacher_id) values
  ('10000000-0000-0000-0000-000000000001', 'X IPA 1', 10, '2026/2027', '00000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000002', 'XI IPS 1', 11, '2026/2027', '00000000-0000-0000-0000-000000000003');

insert into public.subjects (id, code, name) values
  ('20000000-0000-0000-0000-000000000001', 'MTK', 'Matematika'),
  ('20000000-0000-0000-0000-000000000002', 'BIN', 'Bahasa Indonesia'),
  ('20000000-0000-0000-0000-000000000003', 'BIG', 'Bahasa Inggris'),
  ('20000000-0000-0000-0000-000000000004', 'FIS', 'Fisika'),
  ('20000000-0000-0000-0000-000000000005', 'BIO', 'Biologi'),
  ('20000000-0000-0000-0000-000000000006', 'SEJ', 'Sejarah');

-- ---------- Lengkapi profil ----------
update public.profiles set identity_number = '198501012010011001' where id = '00000000-0000-0000-0000-000000000002';
update public.profiles set identity_number = '198703152011012002' where id = '00000000-0000-0000-0000-000000000003';
update public.profiles set identity_number = '2026001', class_id = '10000000-0000-0000-0000-000000000001'
  where id = '00000000-0000-0000-0000-000000000004';
update public.profiles set identity_number = '2026002', class_id = '10000000-0000-0000-0000-000000000001'
  where id = '00000000-0000-0000-0000-000000000005';
update public.profiles set identity_number = '2026003', class_id = '10000000-0000-0000-0000-000000000001'
  where id = '00000000-0000-0000-0000-000000000006';

insert into public.parent_students (parent_id, student_id) values
  ('00000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000004');

-- ---------- Jadwal X IPA 1 (Senin - Jumat, 3 sesi per hari) ----------
insert into public.schedules (class_id, subject_id, teacher_id, day_of_week, start_time, end_time, room)
select
  '10000000-0000-0000-0000-000000000001',
  ('20000000-0000-0000-0000-00000000000' || (((d + s) % 6) + 1))::uuid,
  case when (d + s) % 2 = 0 then '00000000-0000-0000-0000-000000000002'::uuid
       else '00000000-0000-0000-0000-000000000003'::uuid end,
  d,
  (array['07:00', '08:30', '10:15'])[s + 1]::time,
  (array['08:30', '10:00', '11:45'])[s + 1]::time,
  'Ruang ' || (101 + s)
from generate_series(1, 5) as d, generate_series(0, 2) as s;

-- ---------- Jadwal XI IPS 1 ----------
insert into public.schedules (class_id, subject_id, teacher_id, day_of_week, start_time, end_time, room)
select
  '10000000-0000-0000-0000-000000000002',
  ('20000000-0000-0000-0000-00000000000' || (((d + s + 3) % 6) + 1))::uuid,
  '00000000-0000-0000-0000-000000000003',
  d,
  (array['07:00', '08:30'])[s + 1]::time,
  (array['08:30', '10:00'])[s + 1]::time,
  'Ruang 201'
from generate_series(1, 5) as d, generate_series(0, 1) as s;

-- ---------- Pengumuman ----------
insert into public.announcements (title, content, audience, is_pinned, author_id, created_at) values
  ('Penilaian Akhir Semester Ganjil',
   'Penilaian Akhir Semester (PAS) ganjil akan dilaksanakan mulai 7 Desember. Siswa diharapkan mempersiapkan diri dan melunasi administrasi sebelum ujian.',
   'all', true, '00000000-0000-0000-0000-000000000001', now() - interval '1 day'),
  ('Rapat Orang Tua Murid',
   'Diundang kepada seluruh orang tua/wali murid untuk hadir pada rapat komite sekolah hari Sabtu pukul 09.00 di aula sekolah.',
   'parent', false, '00000000-0000-0000-0000-000000000001', now() - interval '2 days'),
  ('Lomba Karya Ilmiah Remaja',
   'Pendaftaran lomba KIR tingkat kota dibuka hingga akhir bulan. Hubungi wali kelas masing-masing untuk informasi lebih lanjut.',
   'student', false, '00000000-0000-0000-0000-000000000002', now() - interval '4 days'),
  ('Pengumpulan Nilai Harian',
   'Bapak/Ibu guru dimohon menginput nilai harian paling lambat Jumat minggu ini.',
   'teacher', false, '00000000-0000-0000-0000-000000000001', now() - interval '5 days');

-- ---------- Tugas ----------
insert into public.assignments (class_id, subject_id, teacher_id, title, description, due_at) values
  ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002',
   'Latihan Soal Persamaan Kuadrat', 'Kerjakan soal halaman 45 nomor 1 - 20 di buku tulis.', now() + interval '2 days'),
  ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000003',
   'Menulis Teks Eksposisi', 'Tulis teks eksposisi minimal 3 paragraf dengan tema lingkungan.', now() + interval '5 days'),
  ('10000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000002',
   'Laporan Praktikum Gerak Lurus', 'Susun laporan praktikum sesuai format yang dibagikan.', now() - interval '1 day');

-- ---------- Absensi 2 minggu terakhir (hari kerja) ----------
insert into public.attendances (student_id, class_id, date, status, recorded_by)
select
  s.id,
  '10000000-0000-0000-0000-000000000001',
  d::date,
  (array['present', 'present', 'present', 'present', 'present', 'present', 'present', 'sick', 'permit', 'absent'])
    [1 + abs(hashtext(s.id::text || d::text)) % 10]::public.attendance_status,
  '00000000-0000-0000-0000-000000000002'
from (values
  ('00000000-0000-0000-0000-000000000004'::uuid),
  ('00000000-0000-0000-0000-000000000005'::uuid),
  ('00000000-0000-0000-0000-000000000006'::uuid)
) as s(id),
generate_series(current_date - 14, current_date - 1, interval '1 day') as d
where extract(isodow from d) < 6;

-- ---------- Nilai ----------
-- Jenis penilaian (UH, TUGAS, PTS, ...) berasal dari tabel assessment_types (migrasi 0004).
insert into public.grades (student_id, subject_id, teacher_id, assessment_type_id, score, semester, academic_year, description)
select
  st.id,
  sb.id,
  '00000000-0000-0000-0000-000000000002',
  at.id,
  65 + abs(hashtext(st.id::text || sb.id::text || gt.code)) % 35,
  1,
  '2026/2027',
  gt.label
from (values
  ('00000000-0000-0000-0000-000000000004'::uuid),
  ('00000000-0000-0000-0000-000000000005'::uuid),
  ('00000000-0000-0000-0000-000000000006'::uuid)
) as st(id)
cross join public.subjects sb
cross join (values ('UH', 'Ulangan Harian 1'), ('TUGAS', 'Tugas 1'), ('PTS', 'PTS Ganjil')) as gt(code, label)
join public.assessment_types at on at.code = gt.code;
