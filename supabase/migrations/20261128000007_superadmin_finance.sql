-- =====================================================================
-- 1) Super Admin: kontrol akun (blokir, ubah role, paksa keluar),
--    log aktivitas, dan laporan kendala pengguna.
-- 2) Keuangan sekolah: jenis biaya (SPP, pembangunan, dll), tagihan siswa,
--    pembayaran + kuitansi, gaji guru/staf, kas masuk/keluar, buku kas.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Status blokir akun
-- ---------------------------------------------------------------------
alter table public.profiles
  add column blocked_at timestamptz,
  add column blocked_reason text;

-- Akun terblokir kehilangan seluruh hak role (admin/staf) di RLS.
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid() and blocked_at is null;
$$;

create or replace function public.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() = 'superadmin', false);
$$;

-- Super admin mewarisi semua hak admin.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() in ('admin', 'superadmin'), false);
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(public.current_user_role() in ('superadmin', 'admin', 'teacher'), false);
$$;

grant execute on function public.is_superadmin() to authenticated;

-- Aturan perubahan profil:
--  * non-admin: hanya data pribadi;
--  * admin: tidak boleh menyentuh role admin/super admin & status blokir;
--  * siapa pun tidak bisa mengubah role / blokir akunnya sendiri.
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    return new; -- SQL Editor / service role
  end if;

  if not public.is_admin() then
    new.role := old.role;
    new.class_id := old.class_id;
    new.identity_number := old.identity_number;
    new.blocked_at := old.blocked_at;
    new.blocked_reason := old.blocked_reason;
  elsif not public.is_superadmin() then
    if old.role in ('admin', 'superadmin') or new.role in ('admin', 'superadmin') then
      new.role := old.role;
    end if;
    new.blocked_at := old.blocked_at;
    new.blocked_reason := old.blocked_reason;
  end if;

  if new.id = auth.uid() then
    new.role := old.role;
    new.blocked_at := old.blocked_at;
    new.blocked_reason := old.blocked_reason;
  end if;
  return new;
end;
$$;

-- Admin biasa tidak boleh mengubah / menghapus profil admin & super admin.
drop policy if exists "profiles_admin_all" on public.profiles;
create policy "profiles_admin_manage" on public.profiles
  for all to authenticated
  using ((select public.is_superadmin()) or ((select public.is_admin()) and role not in ('admin', 'superadmin')))
  with check ((select public.is_superadmin()) or ((select public.is_admin()) and role not in ('admin', 'superadmin')));

-- ---------------------------------------------------------------------
-- Log aktivitas (hanya super admin yang bisa membaca)
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text,
  summary text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);

alter table public.audit_logs enable row level security;
create policy "audit_logs_superadmin_select" on public.audit_logs
  for select to authenticated using ((select public.is_superadmin()));

-- Internal: hanya dipanggil fungsi/trigger lain.
create or replace function public.write_audit_log(
  p_action text,
  p_target_type text,
  p_target_id text,
  p_summary text default null,
  p_details jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.audit_logs (actor_id, action, target_type, target_id, summary, details)
  values (auth.uid(), p_action, p_target_type, p_target_id, p_summary, coalesce(p_details, '{}'::jsonb));
$$;
revoke execute on function public.write_audit_log(text, text, text, text, jsonb) from public, anon, authenticated;

-- Trigger generik pencatat perubahan data penting (keuangan, pengaturan).
create or replace function public.audit_row_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row jsonb := to_jsonb(coalesce(new, old));
begin
  perform public.write_audit_log(
    lower(tg_op),
    tg_table_name,
    coalesce(v_row ->> 'id', v_row ->> 'employee_id'),
    null,
    jsonb_build_object(
      'old', case when tg_op <> 'INSERT' then to_jsonb(old) end,
      'new', case when tg_op <> 'DELETE' then to_jsonb(new) end
    )
  );
  return null;
end;
$$;

create trigger school_settings_audit after update on public.school_settings
  for each row execute function public.audit_row_change();

-- ---------------------------------------------------------------------
-- Manajemen akun: admin hanya untuk guru/siswa/ortu; super admin semua.
-- ---------------------------------------------------------------------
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
  if p_role in ('admin', 'superadmin') and not public.is_superadmin() then
    raise exception 'Hanya super admin yang dapat membuat akun admin.' using errcode = '42501';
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

  update public.profiles
  set identity_number = nullif(trim(p_identity_number), ''),
      class_id = p_class_id,
      phone = nullif(trim(p_phone), '')
  where id = v_id;

  perform public.write_audit_log('create_account', 'profiles', v_id::text,
    format('Membuat akun %s (%s)', trim(p_full_name), p_role), jsonb_build_object('email', v_email, 'role', p_role));
  return v_id;
end;
$$;

/** Admin biasa tidak boleh mengelola akun admin / super admin lain. */
create or replace function public.assert_can_manage_account(p_user_id uuid)
returns public.user_role
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role public.user_role;
begin
  if not public.is_admin() then
    raise exception 'Hanya admin yang dapat mengelola akun.' using errcode = '42501';
  end if;
  select role into v_role from public.profiles where id = p_user_id;
  if not found then
    raise exception 'Pengguna tidak ditemukan.';
  end if;
  if v_role in ('admin', 'superadmin') and not public.is_superadmin() and p_user_id <> auth.uid() then
    raise exception 'Akun admin hanya dapat dikelola oleh super admin.' using errcode = '42501';
  end if;
  return v_role;
end;
$$;
revoke execute on function public.assert_can_manage_account(uuid) from public, anon, authenticated;

create or replace function public.admin_set_password(p_user_id uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_can_manage_account(p_user_id);
  if char_length(coalesce(p_password, '')) < 8 then
    raise exception 'Kata sandi minimal 8 karakter.';
  end if;
  update auth.users
  set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
  where id = p_user_id;
  perform public.write_audit_log('reset_password', 'profiles', p_user_id::text, 'Reset kata sandi');
end;
$$;

create or replace function public.admin_delete_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
begin
  perform public.assert_can_manage_account(p_user_id);
  if p_user_id = auth.uid() then
    raise exception 'Tidak dapat menghapus akun sendiri.';
  end if;
  select full_name into v_name from public.profiles where id = p_user_id;
  delete from auth.users where id = p_user_id; -- profil ikut terhapus (cascade)
  perform public.write_audit_log('delete_account', 'profiles', p_user_id::text, format('Menghapus akun %s', v_name));
end;
$$;

-- ---------- Khusus super admin ----------
create or replace function public.assert_superadmin_target(p_user_id uuid)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_superadmin() then
    raise exception 'Hanya super admin yang dapat melakukan tindakan ini.' using errcode = '42501';
  end if;
  if p_user_id = auth.uid() then
    raise exception 'Tindakan ini tidak dapat dilakukan pada akun sendiri.';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'Pengguna tidak ditemukan.';
  end if;
end;
$$;
revoke execute on function public.assert_superadmin_target(uuid) from public, anon, authenticated;

/** Blokir: tidak bisa login, sesi aktif diputus, hak akses RLS dicabut. */
create or replace function public.superadmin_set_blocked(p_user_id uuid, p_blocked boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_superadmin_target(p_user_id);

  update public.profiles
  set blocked_at = case when p_blocked then now() end,
      blocked_reason = case when p_blocked then nullif(trim(p_reason), '') end
  where id = p_user_id;

  -- Tanggal jauh (bukan 'infinity') agar tetap terbaca oleh layanan Auth.
  update auth.users
  set banned_until = case when p_blocked then now() + interval '100 years' end, updated_at = now()
  where id = p_user_id;

  if p_blocked then
    delete from auth.sessions where user_id = p_user_id;
  end if;

  perform public.write_audit_log(case when p_blocked then 'block' else 'unblock' end, 'profiles', p_user_id::text,
    case when p_blocked then 'Memblokir akun' else 'Membuka blokir akun' end, jsonb_build_object('reason', p_reason));
end;
$$;

create or replace function public.superadmin_set_role(p_user_id uuid, p_role public.user_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.user_role;
begin
  perform public.assert_superadmin_target(p_user_id);
  select role into v_old from public.profiles where id = p_user_id;

  update public.profiles
  set role = p_role,
      class_id = case when p_role = 'student' then class_id end
  where id = p_user_id;

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || jsonb_build_object('role', p_role), updated_at = now()
  where id = p_user_id;

  -- Paksa login ulang agar menu/hak akses langsung mengikuti role baru.
  delete from auth.sessions where user_id = p_user_id;

  perform public.write_audit_log('change_role', 'profiles', p_user_id::text,
    format('Mengubah role %s → %s', v_old, p_role), jsonb_build_object('from', v_old, 'to', p_role));
end;
$$;

/** Memutus semua sesi login pengguna (mis. HP hilang / akun dipakai orang lain). */
create or replace function public.superadmin_sign_out_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_superadmin_target(p_user_id);
  delete from auth.sessions where user_id = p_user_id;
  perform public.write_audit_log('force_sign_out', 'profiles', p_user_id::text, 'Mengeluarkan paksa dari semua perangkat');
end;
$$;

revoke execute on function public.superadmin_set_blocked(uuid, boolean, text) from public, anon;
revoke execute on function public.superadmin_set_role(uuid, public.user_role) from public, anon;
revoke execute on function public.superadmin_sign_out_user(uuid) from public, anon;
grant execute on function public.superadmin_set_blocked(uuid, boolean, text) to authenticated;
grant execute on function public.superadmin_set_role(uuid, public.user_role) to authenticated;
grant execute on function public.superadmin_sign_out_user(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Laporan kendala (semua pengguna bisa melapor; admin/super admin menangani)
-- ---------------------------------------------------------------------
create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  category text not null default 'other' check (category in ('account', 'data', 'bug', 'request', 'other')),
  subject text not null check (char_length(trim(subject)) >= 3),
  description text not null check (char_length(trim(description)) >= 5),
  status text not null default 'open' check (status in ('open', 'in_progress', 'resolved', 'closed')),
  response text,
  handled_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_tickets_reporter_idx on public.support_tickets (reporter_id);
create index support_tickets_status_idx on public.support_tickets (status, created_at desc);

create or replace function public.touch_support_ticket()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  if auth.uid() is not null then
    new.handled_by := auth.uid();
  end if;
  if new.status in ('resolved', 'closed') and old.status not in ('resolved', 'closed') then
    new.resolved_at := now();
  elsif new.status in ('open', 'in_progress') then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;
create trigger support_tickets_touch before update on public.support_tickets
  for each row execute function public.touch_support_ticket();

alter table public.support_tickets enable row level security;
create policy "support_tickets_insert_own" on public.support_tickets
  for insert to authenticated
  with check (reporter_id = (select auth.uid()) and status = 'open' and response is null and handled_by is null);
create policy "support_tickets_select" on public.support_tickets
  for select to authenticated using (reporter_id = (select auth.uid()) or (select public.is_admin()));
create policy "support_tickets_admin_update" on public.support_tickets
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "support_tickets_admin_delete" on public.support_tickets
  for delete to authenticated using ((select public.is_admin()));

-- =====================================================================
-- KEUANGAN
-- =====================================================================
alter table public.school_settings add column payment_info text;

-- Jenis biaya: SPP, uang pembangunan, seragam, kegiatan, dll.
create table public.fee_types (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  billing_cycle text not null default 'once' check (billing_cycle in ('monthly', 'semester', 'yearly', 'once')),
  default_amount numeric(14, 2) not null default 0 check (default_amount >= 0),
  description text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Tagihan per siswa. `period`: 'YYYY-MM' (bulanan), '2026/2027-1' (semester), '2026/2027' (tahunan), '' (sekali).
create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.profiles (id) on delete cascade,
  fee_type_id uuid not null references public.fee_types (id) on delete restrict,
  period text not null default '',
  title text not null,
  amount numeric(14, 2) not null check (amount >= 0),
  discount numeric(14, 2) not null default 0 check (discount >= 0),
  paid_amount numeric(14, 2) not null default 0,
  status text generated always as (
    case
      when paid_amount >= amount - discount then 'paid'
      when paid_amount > 0 then 'partial'
      else 'unpaid'
    end
  ) stored,
  due_date date,
  note text,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, fee_type_id, period)
);
create index invoices_student_idx on public.invoices (student_id);
create index invoices_status_idx on public.invoices (status);

create or replace function public.validate_invoice()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.discount > new.amount then
    raise exception 'Potongan tidak boleh melebihi nominal tagihan.';
  end if;
  if new.paid_amount > new.amount - new.discount then
    raise exception 'Nominal tagihan tidak boleh lebih kecil dari yang sudah dibayar (Rp %).', replace(to_char(new.paid_amount, 'FM999,999,999,999'), ',', '.');
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger invoices_validate before insert or update on public.invoices
  for each row execute function public.validate_invoice();

create sequence public.payment_receipt_seq;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices (id) on delete cascade,
  amount numeric(14, 2) not null check (amount > 0),
  paid_at date not null default current_date,
  method text not null default 'cash' check (method in ('cash', 'transfer', 'qris', 'other')),
  receipt_no text not null unique
    default ('KW' || to_char(current_date, 'YYYYMM') || '-' || lpad(nextval('public.payment_receipt_seq')::text, 5, '0')),
  note text,
  received_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index payments_invoice_idx on public.payments (invoice_id);
create index payments_paid_at_idx on public.payments (paid_at);

-- Total terbayar tagihan selalu dihitung ulang dari tabel pembayaran.
create or replace function public.refresh_invoice_paid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invoice uuid := coalesce(new.invoice_id, old.invoice_id);
  v_total numeric;
  v_due numeric;
begin
  select coalesce(sum(amount), 0) into v_total from public.payments where invoice_id = v_invoice;
  select amount - discount into v_due from public.invoices where id = v_invoice;
  if v_due is null then
    return null; -- tagihan sedang dihapus (cascade)
  end if;
  if v_total > v_due then
    raise exception 'Pembayaran melebihi sisa tagihan. Sisa yang harus dibayar: Rp %.',
      replace(to_char(greatest(v_due - (v_total - coalesce(new.amount, 0)), 0), 'FM999,999,999,999'), ',', '.');
  end if;
  update public.invoices set paid_amount = v_total where id = v_invoice;
  return null;
end;
$$;
create trigger payments_refresh_invoice after insert or update or delete on public.payments
  for each row execute function public.refresh_invoice_paid();

-- Data gaji tetap per pegawai (guru / staf).
create table public.salary_profiles (
  employee_id uuid primary key references public.profiles (id) on delete cascade,
  base_salary numeric(14, 2) not null default 0 check (base_salary >= 0),
  allowance numeric(14, 2) not null default 0 check (allowance >= 0),
  bank_name text,
  bank_account text,
  updated_at timestamptz not null default now()
);
create trigger salary_profiles_set_updated_at before update on public.salary_profiles
  for each row execute function public.set_updated_at();

-- Penggajian per bulan (period 'YYYY-MM').
create table public.payrolls (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.profiles (id) on delete cascade,
  period text not null check (period ~ '^\d{4}-\d{2}$'),
  base_salary numeric(14, 2) not null default 0 check (base_salary >= 0),
  allowance numeric(14, 2) not null default 0 check (allowance >= 0),
  bonus numeric(14, 2) not null default 0 check (bonus >= 0),
  deduction numeric(14, 2) not null default 0 check (deduction >= 0),
  net_amount numeric(14, 2) generated always as (base_salary + allowance + bonus - deduction) stored,
  status text not null default 'draft' check (status in ('draft', 'paid')),
  paid_at date,
  note text,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (employee_id, period)
);
create index payrolls_period_idx on public.payrolls (period);

create or replace function public.validate_payroll()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.base_salary + new.allowance + new.bonus - new.deduction < 0 then
    raise exception 'Potongan gaji melebihi total pendapatan.';
  end if;
  if new.status = 'paid' and new.paid_at is null then
    new.paid_at := current_date;
  elsif new.status = 'draft' then
    new.paid_at := null;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger payrolls_validate before insert or update on public.payrolls
  for each row execute function public.validate_payroll();

-- Kas masuk / keluar di luar SPP & gaji (dana BOS, pembangunan gedung, listrik, ATK, ...).
create table public.cash_transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('income', 'expense')),
  category text not null check (char_length(trim(category)) > 0),
  amount numeric(14, 2) not null check (amount > 0),
  transaction_date date not null default current_date,
  description text not null check (char_length(trim(description)) > 0),
  reference text,
  created_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index cash_transactions_date_idx on public.cash_transactions (transaction_date);

-- Buku kas gabungan: pembayaran siswa + gaji dibayar + kas manual.
create view public.finance_ledger with (security_invoker = true) as
  select
    p.id,
    'income'::text as type,
    ft.name as category,
    p.amount,
    p.paid_at as transaction_date,
    i.title || ' — ' || s.full_name as description,
    p.receipt_no as reference,
    'payment'::text as source
  from public.payments p
  join public.invoices i on i.id = p.invoice_id
  join public.fee_types ft on ft.id = i.fee_type_id
  join public.profiles s on s.id = i.student_id
  union all
  select
    pr.id,
    'expense',
    'Gaji Pegawai',
    pr.net_amount,
    pr.paid_at,
    'Gaji ' || e.full_name || ' (' || pr.period || ')',
    null,
    'payroll'
  from public.payrolls pr
  join public.profiles e on e.id = pr.employee_id
  where pr.status = 'paid'
  union all
  select c.id, c.type, c.category, c.amount, c.transaction_date, c.description, c.reference, 'manual'
  from public.cash_transactions c;

grant select on public.finance_ledger to authenticated;

-- ---------- RLS keuangan ----------
alter table public.fee_types enable row level security;
alter table public.invoices enable row level security;
alter table public.payments enable row level security;
alter table public.salary_profiles enable row level security;
alter table public.payrolls enable row level security;
alter table public.cash_transactions enable row level security;

create policy "fee_types_select_authenticated" on public.fee_types
  for select to authenticated using (true);
create policy "fee_types_admin_all" on public.fee_types
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Guru tidak melihat keuangan siswa; hanya siswa ybs, orang tuanya, dan admin.
create policy "invoices_select" on public.invoices
  for select to authenticated
  using (student_id = (select auth.uid()) or public.is_parent_of(student_id) or (select public.is_admin()));
create policy "invoices_admin_all" on public.invoices
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "payments_select" on public.payments
  for select to authenticated
  using (
    (select public.is_admin())
    or exists (
      select 1 from public.invoices i
      where i.id = invoice_id and (i.student_id = (select auth.uid()) or public.is_parent_of(i.student_id))
    )
  );
create policy "payments_admin_all" on public.payments
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "salary_profiles_select" on public.salary_profiles
  for select to authenticated using (employee_id = (select auth.uid()) or (select public.is_admin()));
create policy "salary_profiles_admin_all" on public.salary_profiles
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- Pegawai hanya melihat slip gaji yang sudah dibayar.
create policy "payrolls_select" on public.payrolls
  for select to authenticated
  using ((employee_id = (select auth.uid()) and status = 'paid') or (select public.is_admin()));
create policy "payrolls_admin_all" on public.payrolls
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

create policy "cash_transactions_admin_all" on public.cash_transactions
  for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

grant usage on sequence public.payment_receipt_seq to authenticated;

-- ---------- Jejak audit keuangan ----------
create trigger fee_types_audit after insert or update or delete on public.fee_types
  for each row execute function public.audit_row_change();
create trigger invoices_audit after delete on public.invoices
  for each row execute function public.audit_row_change();
create trigger payments_audit after insert or update or delete on public.payments
  for each row execute function public.audit_row_change();
create trigger salary_profiles_audit after insert or update or delete on public.salary_profiles
  for each row execute function public.audit_row_change();
create trigger payrolls_audit after insert or update or delete on public.payrolls
  for each row execute function public.audit_row_change();
create trigger cash_transactions_audit after insert or update or delete on public.cash_transactions
  for each row execute function public.audit_row_change();
