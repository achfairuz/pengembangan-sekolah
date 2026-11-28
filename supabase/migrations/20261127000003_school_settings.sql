-- =====================================================================
-- Pengaturan sekolah (satu baris). Nama sekolah, kontak, tahun ajaran dan
-- semester aktif dikelola di database, bukan di kode aplikasi.
-- =====================================================================

create table public.school_settings (
  id boolean primary key default true check (id), -- memastikan hanya ada satu baris
  app_name text not null,
  school_name text not null,
  address text,
  phone text,
  email text,
  academic_year text not null check (academic_year ~ '^\d{4}/\d{4}$'),
  semester smallint not null check (semester in (1, 2)),
  updated_at timestamptz not null default now()
);

create trigger school_settings_set_updated_at before update on public.school_settings
  for each row execute function public.set_updated_at();

alter table public.school_settings enable row level security;

-- Dibaca juga oleh halaman login (sebelum masuk), jadi terbuka untuk anon.
create policy "school_settings_select_public" on public.school_settings
  for select to anon, authenticated using (true);
create policy "school_settings_admin_write" on public.school_settings
  for all to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
