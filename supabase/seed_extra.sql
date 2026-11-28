-- =====================================================================
-- Data contoh tambahan (fitur akademik & administrasi).
-- Aman dijalankan ulang: memakai `on conflict do nothing` / pengecekan.
-- Kata sandi akun contoh: password123 (ganti setelah dicoba).
-- =====================================================================

-- ---------- Akun pimpinan ----------
do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('00000000-0000-0000-0000-000000000008'::uuid, 'kepsek@sekolah.test',  'Dr. Ahmad Fauzi, M.Pd.', 'teacher', '197203101998031004'),
      ('00000000-0000-0000-0000-000000000009'::uuid, 'wakasek@sekolah.test', 'Dewi Lestari, S.Pd.',    'teacher', '198109222006042003')
    ) as t(id, email, full_name, role, nip)
  loop
    continue when exists (select 1 from auth.users where id = u.id);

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
    update public.profiles set identity_number = u.nip where id = u.id;
  end loop;
end;
$$;

-- ---------- Mata pelajaran lengkap (Kurikulum Merdeka SMA) ----------
update public.subjects set category = 'Peminatan MIPA' where code in ('FIS', 'BIO');

insert into public.subjects (code, name, category, kkm) values
  ('PAI',  'Pendidikan Agama dan Budi Pekerti',     'Umum', 75),
  ('PPKN', 'Pendidikan Pancasila',                  'Umum', 75),
  ('PJOK', 'Pendidikan Jasmani, Olahraga, dan Kesehatan', 'Umum', 75),
  ('SBD',  'Seni Budaya',                           'Umum', 75),
  ('INF',  'Informatika',                           'Umum', 75),
  ('PKWU', 'Prakarya dan Kewirausahaan',            'Umum', 75),
  ('KIM',  'Kimia',                                 'Peminatan MIPA', 75),
  ('GEO',  'Geografi',                              'Peminatan IPS', 75),
  ('EKO',  'Ekonomi',                               'Peminatan IPS', 75),
  ('SOS',  'Sosiologi',                             'Peminatan IPS', 75),
  ('BSD',  'Bahasa Daerah',                         'Muatan Lokal', 75)
on conflict (code) do nothing;

-- ---------- Struktur organisasi ----------
update public.positions set holder_id = '00000000-0000-0000-0000-000000000008' where name = 'Kepala Sekolah';
update public.positions set holder_id = '00000000-0000-0000-0000-000000000009' where name = 'Wakil Kepala Sekolah Bidang Kurikulum';
update public.positions set holder_id = '00000000-0000-0000-0000-000000000002' where name = 'Wakil Kepala Sekolah Bidang Kesiswaan';
update public.positions set holder_id = '00000000-0000-0000-0000-000000000003' where name = 'Koordinator Bimbingan Konseling';

-- ---------- Guru pengampu ----------
insert into public.teacher_subjects (teacher_id, subject_id)
select t.teacher_id::uuid, s.id
from (values
  ('00000000-0000-0000-0000-000000000002', 'MTK'),
  ('00000000-0000-0000-0000-000000000002', 'FIS'),
  ('00000000-0000-0000-0000-000000000003', 'BIN'),
  ('00000000-0000-0000-0000-000000000003', 'BIG'),
  ('00000000-0000-0000-0000-000000000003', 'SEJ'),
  ('00000000-0000-0000-0000-000000000003', 'BIO'),
  ('00000000-0000-0000-0000-000000000009', 'KIM')
) as t(teacher_id, code)
join public.subjects s on s.code = t.code
on conflict do nothing;

-- ---------- Kalender akademik ----------
insert into public.calendar_events (id, title, description, type, start_date, end_date, created_by) values
  ('30000000-0000-0000-0000-000000000001', 'Penilaian Akhir Semester Ganjil', 'PAS seluruh kelas sesuai jadwal ujian.',
   'exam', '2026-12-07', '2026-12-12', '00000000-0000-0000-0000-000000000001'),
  ('30000000-0000-0000-0000-000000000002', 'Class Meeting', 'Lomba antarkelas setelah PAS.',
   'event', '2026-12-14', '2026-12-18', '00000000-0000-0000-0000-000000000001'),
  ('30000000-0000-0000-0000-000000000003', 'Libur Akhir Semester Ganjil', 'Kegiatan belajar dimulai kembali 4 Januari 2027.',
   'holiday', '2026-12-21', '2027-01-02', '00000000-0000-0000-0000-000000000001')
on conflict (id) do nothing;

insert into public.announcements (title, content, audience, category, is_pinned, author_id, event_id)
select 'Libur Akhir Semester Ganjil',
       'Libur akhir semester ganjil berlangsung 21 Desember 2026 - 2 Januari 2027. Kegiatan belajar mengajar dimulai kembali Senin, 4 Januari 2027.',
       'all', 'holiday', true, '00000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000003'
where not exists (select 1 from public.announcements where event_id = '30000000-0000-0000-0000-000000000003');

-- ---------- Nilai tambahan: kuis & praktik ----------
insert into public.grades (student_id, subject_id, teacher_id, assessment_type_id, score, semester, academic_year, description)
select st.id, sb.id, '00000000-0000-0000-0000-000000000002', at.id,
       65 + abs(hashtext(st.id::text || sb.id::text || at.code)) % 35, 1, '2026/2027', gt.label
from (values
  ('00000000-0000-0000-0000-000000000004'::uuid),
  ('00000000-0000-0000-0000-000000000005'::uuid),
  ('00000000-0000-0000-0000-000000000006'::uuid)
) as st(id)
cross join (select * from public.subjects where code in ('MTK', 'BIN', 'BIG', 'FIS', 'BIO', 'SEJ')) sb
cross join (values ('KUIS', 'Kuis 1'), ('PRAKTIK', 'Proyek 1')) as gt(code, label)
join public.assessment_types at on at.code = gt.code
where not exists (
  select 1 from public.grades g where g.student_id = st.id and g.subject_id = sb.id and g.assessment_type_id = at.id
);

-- ---------- Rapor contoh (sudah diterbitkan untuk Andi) ----------
insert into public.report_cards (student_id, academic_year, semester, homeroom_note, published_at, updated_by) values
  ('00000000-0000-0000-0000-000000000004', '2026/2027', 1,
   'Andi menunjukkan perkembangan yang baik, aktif di kelas, dan bertanggung jawab. Tingkatkan ketelitian dalam mengerjakan soal hitungan.',
   now(), '00000000-0000-0000-0000-000000000002')
on conflict (student_id, academic_year, semester) do nothing;
