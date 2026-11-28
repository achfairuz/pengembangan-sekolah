-- =====================================================================
-- Fitur akademik & administrasi:
--   mapel + KKM, guru pengampu, jenis penilaian berbobot, skala predikat,
--   struktur organisasi, kalender akademik/libur, kategori pengumuman,
--   rapor (catatan wali kelas + status terbit), manajemen akun oleh admin.
-- Semua nilai default di bawah adalah DATA awal yang bisa diubah admin.
-- =====================================================================

-- ---------- Mata pelajaran: KKM & kelompok ----------
alter table public.subjects
  add column kkm smallint not null default 75 check (kkm between 0 and 100),
  add column category text not null default 'Umum';

-- ---------- Guru pengampu ----------
create table public.teacher_subjects (
  teacher_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  primary key (teacher_id, subject_id)
);
create index teacher_subjects_subject_idx on public.teacher_subjects (subject_id);

-- ---------- Jenis penilaian (bobot untuk nilai rapor) ----------
create table public.assessment_types (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  weight numeric(5, 2) not null default 1 check (weight >= 0),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);

insert into public.assessment_types (code, name, weight, sort_order) values
  ('KUIS', 'Kuis', 10, 1),
  ('UH', 'Ulangan Harian', 20, 2),
  ('TUGAS', 'Tugas', 15, 3),
  ('PRAKTIK', 'Praktik / Proyek', 15, 4),
  ('PTS', 'Penilaian Tengah Semester', 20, 5),
  ('PAS', 'Penilaian Akhir Semester', 20, 6);

-- ---------- Nilai: pakai jenis penilaian dari tabel (ganti enum lama) ----------
alter table public.grades add column assessment_type_id uuid references public.assessment_types (id) on delete restrict;

update public.grades g
set assessment_type_id = a.id
from public.assessment_types a
where a.code = case g.type
  when 'daily' then 'UH'
  when 'assignment' then 'TUGAS'
  when 'midterm' then 'PTS'
  when 'final' then 'PAS'
end;

alter table public.grades alter column assessment_type_id set not null;
alter table public.grades drop column type;
drop type public.grade_type;
create index grades_assessment_type_idx on public.grades (assessment_type_id);

-- ---------- Skala predikat ----------
create table public.grade_predicates (
  letter text primary key,
  min_score numeric(5, 2) not null unique check (min_score between 0 and 100),
  description text not null
);

insert into public.grade_predicates (letter, min_score, description) values
  ('A', 90, 'Sangat baik'),
  ('B', 80, 'Baik'),
  ('C', 70, 'Cukup'),
  ('D', 0, 'Perlu bimbingan');

-- ---------- Struktur organisasi (bertingkat) ----------
create table public.positions (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  parent_id uuid references public.positions (id) on delete set null,
  holder_id uuid references public.profiles (id) on delete set null,
  sort_order smallint not null default 0,
  created_at timestamptz not null default now()
);
create index positions_parent_idx on public.positions (parent_id);

with head as (
  insert into public.positions (name, sort_order) values ('Kepala Sekolah', 0) returning id
),
deputies as (
  insert into public.positions (name, parent_id, sort_order)
  select v.name, head.id, v.sort_order
  from head, (values
    ('Wakil Kepala Sekolah Bidang Kurikulum', 1),
    ('Wakil Kepala Sekolah Bidang Kesiswaan', 2),
    ('Wakil Kepala Sekolah Bidang Sarana Prasarana', 3),
    ('Wakil Kepala Sekolah Bidang Humas', 4),
    ('Kepala Tata Usaha', 5)
  ) as v(name, sort_order)
  returning id, name
)
insert into public.positions (name, parent_id, sort_order)
select v.name, d.id, v.sort_order
from deputies d
join (values
  ('Wakil Kepala Sekolah Bidang Kurikulum', 'Koordinator Laboratorium', 1),
  ('Wakil Kepala Sekolah Bidang Kurikulum', 'Kepala Perpustakaan', 2),
  ('Wakil Kepala Sekolah Bidang Kesiswaan', 'Koordinator Bimbingan Konseling', 1),
  ('Wakil Kepala Sekolah Bidang Kesiswaan', 'Pembina OSIS', 2)
) as v(parent_name, name, sort_order) on v.parent_name = d.name;

-- ---------- Kalender akademik ----------
create type public.calendar_event_type as enum ('holiday', 'exam', 'event', 'other');

create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 200),
  description text,
  type public.calendar_event_type not null default 'event',
  start_date date not null,
  end_date date not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date >= start_date)
);
create index calendar_events_range_idx on public.calendar_events (start_date, end_date);
create trigger calendar_events_set_updated_at before update on public.calendar_events
  for each row execute function public.set_updated_at();

-- ---------- Kategori pengumuman ----------
create type public.announcement_category as enum ('general', 'academic', 'holiday', 'event', 'urgent');
alter table public.announcements
  add column category public.announcement_category not null default 'general',
  add column event_id uuid references public.calendar_events (id) on delete set null;

-- ---------- Rapor: catatan wali kelas & status terbit ----------
create table public.report_cards (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  academic_year text not null,
  semester smallint not null check (semester in (1, 2)),
  homeroom_note text,
  published_at timestamptz,
  updated_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, academic_year, semester)
);
create trigger report_cards_set_updated_at before update on public.report_cards
  for each row execute function public.set_updated_at();

-- =====================================================================
-- RLS tabel baru
-- =====================================================================
alter table public.teacher_subjects enable row level security;
alter table public.assessment_types enable row level security;
alter table public.grade_predicates enable row level security;
alter table public.positions enable row level security;
alter table public.calendar_events enable row level security;
alter table public.report_cards enable row level security;

create policy "teacher_subjects_select" on public.teacher_subjects for select to authenticated using (true);
create policy "teacher_subjects_admin_all" on public.teacher_subjects for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "assessment_types_select" on public.assessment_types for select to authenticated using (true);
create policy "assessment_types_admin_all" on public.assessment_types for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "grade_predicates_select" on public.grade_predicates for select to authenticated using (true);
create policy "grade_predicates_admin_all" on public.grade_predicates for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "positions_select" on public.positions for select to authenticated using (true);
create policy "positions_admin_all" on public.positions for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "calendar_events_select" on public.calendar_events for select to authenticated using (true);
create policy "calendar_events_admin_all" on public.calendar_events for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Rapor: siswa/ortu hanya melihat rapor yang sudah diterbitkan; guru/admin melihat semua.
create policy "report_cards_select" on public.report_cards for select to authenticated
  using ((select public.is_staff()) or (published_at is not null and public.can_view_student(student_id)));
create policy "report_cards_insert_staff" on public.report_cards for insert to authenticated
  with check ((select public.is_staff()));
create policy "report_cards_update_staff" on public.report_cards for update to authenticated
  using ((select public.is_staff())) with check ((select public.is_staff()));
create policy "report_cards_delete_admin" on public.report_cards for delete to authenticated
  using ((select public.is_admin()));

-- Pengumuman kategori "Libur" hanya boleh dibuat admin.
drop policy "announcements_insert_staff" on public.announcements;
create policy "announcements_insert_staff" on public.announcements for insert to authenticated
  with check (
    (select public.is_staff())
    and author_id = (select auth.uid())
    and (category <> 'holiday' or (select public.is_admin()))
  );

-- =====================================================================
-- Manajemen akun oleh admin (tanpa backend terpisah).
-- Fungsi security definer: dijalankan dengan hak database, tetapi setiap
-- fungsi menolak bila pemanggil bukan admin.
-- =====================================================================
create or replace function public.admin_create_user(
  p_email text,
  p_password text,
  p_full_name text,
  p_role public.user_role,
  p_identity_number text default null,
  p_class_id uuid default null,
  p_phone text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := lower(trim(p_email));
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat membuat akun.' using errcode = '42501';
  end if;
  if v_email !~ '^[^\s@]+@[^\s@]+\.[^\s@]+$' then
    raise exception 'Format email tidak valid.';
  end if;
  if char_length(coalesce(p_password, '')) < 8 then
    raise exception 'Kata sandi minimal 8 karakter.';
  end if;
  if char_length(trim(coalesce(p_full_name, ''))) < 3 then
    raise exception 'Nama minimal 3 karakter.';
  end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then
    raise exception 'Email % sudah terdaftar.', v_email;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'role', p_role),
    jsonb_build_object('full_name', trim(p_full_name)),
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', null, now(), now()
  );

  -- Profil dibuat oleh trigger handle_new_user; lengkapi data tambahan.
  update public.profiles
  set identity_number = nullif(trim(p_identity_number), ''),
      class_id = p_class_id,
      phone = nullif(trim(p_phone), '')
  where id = v_id;

  return v_id;
end;
$$;

create or replace function public.admin_set_password(p_user_id uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat mengganti kata sandi pengguna.' using errcode = '42501';
  end if;
  if char_length(coalesce(p_password, '')) < 8 then
    raise exception 'Kata sandi minimal 8 karakter.';
  end if;
  update auth.users
  set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
  where id = p_user_id;
  if not found then
    raise exception 'Pengguna tidak ditemukan.';
  end if;
end;
$$;

create or replace function public.admin_delete_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat menghapus akun.' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'Tidak dapat menghapus akun sendiri.';
  end if;
  delete from auth.users where id = p_user_id; -- profil ikut terhapus (cascade)
end;
$$;

-- Email & waktu login terakhir hanya ada di auth.users, jadi disediakan lewat fungsi khusus admin.
create or replace function public.admin_list_accounts()
returns table (id uuid, email text, last_sign_in_at timestamptz, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat melihat daftar akun.' using errcode = '42501';
  end if;
  return query
    select u.id, u.email::text, u.last_sign_in_at, u.created_at
    from auth.users u
    order by u.created_at;
end;
$$;

revoke execute on function public.admin_create_user(text, text, text, public.user_role, text, uuid, text) from public, anon;
revoke execute on function public.admin_set_password(uuid, text) from public, anon;
revoke execute on function public.admin_delete_user(uuid) from public, anon;
revoke execute on function public.admin_list_accounts() from public, anon;
grant execute on function public.admin_create_user(text, text, text, public.user_role, text, uuid, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;
grant execute on function public.admin_list_accounts() to authenticated;
