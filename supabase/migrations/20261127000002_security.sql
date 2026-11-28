-- =====================================================================
-- Row Level Security: semua akses data lewat SDK dijaga di database
-- =====================================================================

-- ---------- Helper (security definer agar tidak rekursif terhadap RLS) ----------
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() = 'admin', false);
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() in ('admin', 'teacher'), false);
$$;

create or replace function public.is_parent_of(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.parent_students
    where parent_id = auth.uid() and student_id = p_student_id
  );
$$;

create or replace function public.can_view_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_student_id = auth.uid()
    or public.is_staff()
    or public.is_parent_of(p_student_id);
$$;

create or replace function public.can_view_class(p_class_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_staff()
    or exists (select 1 from public.profiles where id = auth.uid() and class_id = p_class_id)
    or exists (
      select 1
      from public.parent_students ps
      join public.profiles s on s.id = ps.student_id
      where ps.parent_id = auth.uid() and s.class_id = p_class_id
    );
$$;

-- Non-admin hanya boleh mengubah data pribadi (nama, telepon, avatar).
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    new.role := old.role;
    new.class_id := old.class_id;
    new.identity_number := old.identity_number;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_fields before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ---------- Aktifkan RLS ----------
alter table public.profiles enable row level security;
alter table public.classes enable row level security;
alter table public.parent_students enable row level security;
alter table public.subjects enable row level security;
alter table public.schedules enable row level security;
alter table public.announcements enable row level security;
alter table public.assignments enable row level security;
alter table public.attendances enable row level security;
alter table public.grades enable row level security;

-- ---------- profiles ----------
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated using (true);
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));
create policy "profiles_admin_all" on public.profiles
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------- Data master: kelas, mapel, jadwal ----------
create policy "classes_select_authenticated" on public.classes
  for select to authenticated using (true);
create policy "classes_admin_all" on public.classes
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "subjects_select_authenticated" on public.subjects
  for select to authenticated using (true);
create policy "subjects_admin_all" on public.subjects
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "schedules_select_authenticated" on public.schedules
  for select to authenticated using (true);
create policy "schedules_admin_all" on public.schedules
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------- parent_students ----------
create policy "parent_students_select" on public.parent_students
  for select to authenticated
  using (parent_id = (select auth.uid()) or (select public.is_staff()));
create policy "parent_students_admin_all" on public.parent_students
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- ---------- announcements ----------
create policy "announcements_select_by_audience" on public.announcements
  for select to authenticated
  using (
    audience = 'all'
    or (select public.is_staff())
    or audience::text = (select public.current_user_role())::text
  );
create policy "announcements_insert_staff" on public.announcements
  for insert to authenticated
  with check ((select public.is_staff()) and author_id = (select auth.uid()));
create policy "announcements_update_owner" on public.announcements
  for update to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()))
  with check (author_id = (select auth.uid()) or (select public.is_admin()));
create policy "announcements_delete_owner" on public.announcements
  for delete to authenticated
  using (author_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- assignments ----------
create policy "assignments_select_class_members" on public.assignments
  for select to authenticated
  using (public.can_view_class(class_id));
create policy "assignments_insert_staff" on public.assignments
  for insert to authenticated
  with check ((select public.is_staff()) and teacher_id = (select auth.uid()));
create policy "assignments_update_owner" on public.assignments
  for update to authenticated
  using (teacher_id = (select auth.uid()) or (select public.is_admin()))
  with check (teacher_id = (select auth.uid()) or (select public.is_admin()));
create policy "assignments_delete_owner" on public.assignments
  for delete to authenticated
  using (teacher_id = (select auth.uid()) or (select public.is_admin()));

-- ---------- attendances ----------
create policy "attendances_select_related" on public.attendances
  for select to authenticated
  using (public.can_view_student(student_id));
create policy "attendances_write_staff" on public.attendances
  for insert to authenticated
  with check ((select public.is_staff()));
create policy "attendances_update_staff" on public.attendances
  for update to authenticated
  using ((select public.is_staff()))
  with check ((select public.is_staff()));
create policy "attendances_delete_staff" on public.attendances
  for delete to authenticated
  using ((select public.is_staff()));

-- ---------- grades ----------
create policy "grades_select_related" on public.grades
  for select to authenticated
  using (public.can_view_student(student_id));
create policy "grades_insert_staff" on public.grades
  for insert to authenticated
  with check ((select public.is_staff()) and teacher_id = (select auth.uid()));
create policy "grades_update_owner" on public.grades
  for update to authenticated
  using (teacher_id = (select auth.uid()) or (select public.is_admin()))
  with check (teacher_id = (select auth.uid()) or (select public.is_admin()));
create policy "grades_delete_owner" on public.grades
  for delete to authenticated
  using (teacher_id = (select auth.uid()) or (select public.is_admin()));
