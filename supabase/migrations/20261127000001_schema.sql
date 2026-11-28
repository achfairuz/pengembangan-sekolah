-- =====================================================================
-- Skema inti aplikasi sekolah
-- =====================================================================

-- ---------- Enum ----------
create type public.user_role as enum ('admin', 'teacher', 'student', 'parent');
create type public.attendance_status as enum ('present', 'permit', 'sick', 'absent');
create type public.grade_type as enum ('daily', 'assignment', 'midterm', 'final');
create type public.announcement_audience as enum ('all', 'teacher', 'student', 'parent');

-- ---------- Util ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------- Kelas ----------
create table public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  grade_level smallint not null check (grade_level between 1 and 12),
  academic_year text not null,
  homeroom_teacher_id uuid,
  created_at timestamptz not null default now(),
  unique (name, academic_year)
);

-- ---------- Profil pengguna (1:1 dengan auth.users) ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role public.user_role not null default 'student',
  identity_number text, -- NIS untuk siswa, NIP untuk guru
  phone text,
  avatar_url text,
  class_id uuid references public.classes (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.classes
  add constraint classes_homeroom_teacher_id_fkey
  foreign key (homeroom_teacher_id) references public.profiles (id) on delete set null;

-- ---------- Relasi orang tua - siswa ----------
create table public.parent_students (
  parent_id uuid not null references public.profiles (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  primary key (parent_id, student_id)
);

-- ---------- Mata pelajaran ----------
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  created_at timestamptz not null default now()
);

-- ---------- Jadwal pelajaran ----------
create table public.schedules (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  teacher_id uuid references public.profiles (id) on delete set null,
  day_of_week smallint not null check (day_of_week between 1 and 7), -- 1 = Senin (ISO)
  start_time time not null,
  end_time time not null,
  room text,
  created_at timestamptz not null default now(),
  check (end_time > start_time)
);

-- ---------- Pengumuman ----------
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 200),
  content text not null,
  audience public.announcement_audience not null default 'all',
  is_pinned boolean not null default false,
  author_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Tugas ----------
create table public.assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  teacher_id uuid references public.profiles (id) on delete set null,
  title text not null check (char_length(title) between 3 and 200),
  description text,
  due_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Absensi harian ----------
create table public.attendances (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete cascade,
  date date not null default current_date,
  status public.attendance_status not null default 'present',
  note text,
  recorded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, date)
);

-- ---------- Nilai ----------
create table public.grades (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id) on delete cascade,
  teacher_id uuid references public.profiles (id) on delete set null,
  type public.grade_type not null,
  score numeric(5, 2) not null check (score between 0 and 100),
  semester smallint not null check (semester in (1, 2)),
  academic_year text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Index ----------
create index profiles_class_id_idx on public.profiles (class_id);
create index profiles_role_idx on public.profiles (role);
create index parent_students_student_id_idx on public.parent_students (student_id);
create index schedules_class_day_idx on public.schedules (class_id, day_of_week);
create index schedules_teacher_day_idx on public.schedules (teacher_id, day_of_week);
create index announcements_created_at_idx on public.announcements (is_pinned desc, created_at desc);
create index assignments_class_due_idx on public.assignments (class_id, due_at);
create index assignments_teacher_idx on public.assignments (teacher_id);
create index attendances_class_date_idx on public.attendances (class_id, date);
create index grades_student_idx on public.grades (student_id, semester);

-- ---------- Trigger updated_at ----------
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger announcements_set_updated_at before update on public.announcements
  for each row execute function public.set_updated_at();
create trigger assignments_set_updated_at before update on public.assignments
  for each row execute function public.set_updated_at();
create trigger attendances_set_updated_at before update on public.attendances
  for each row execute function public.set_updated_at();
create trigger grades_set_updated_at before update on public.grades
  for each row execute function public.set_updated_at();

-- ---------- Profil otomatis saat user dibuat ----------
-- Role diambil dari app_metadata (hanya bisa di-set oleh admin/service role),
-- sehingga pengguna tidak bisa menaikkan role-nya sendiri.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    coalesce((new.raw_app_meta_data ->> 'role')::public.user_role, 'student')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
