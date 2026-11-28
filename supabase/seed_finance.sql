-- =====================================================================
-- Data contoh: akun super admin, keuangan sekolah, laporan kendala.
-- Kata sandi akun contoh: password123 (segera ganti di produksi).
-- =====================================================================

-- ---------- Akun super admin ----------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change, email_change_token_new
) values (
  '00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000010', 'authenticated', 'authenticated',
  'superadmin@sekolah.test', extensions.crypt('password123', extensions.gen_salt('bf')), now(),
  jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'role', 'superadmin'),
  jsonb_build_object('full_name', 'Super Administrator'),
  now(), now(), '', '', '', ''
);
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(), '00000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000010',
  jsonb_build_object('sub', '00000000-0000-0000-0000-000000000010', 'email', 'superadmin@sekolah.test', 'email_verified', true),
  'email', now(), now(), now()
);

update public.school_settings
set payment_info = 'Transfer ke Bank BRI 0123-01-000123-30-1 a.n. Bendahara SMA Negeri Contoh, atau bayar tunai di ruang TU (Senin–Jumat 07.30–14.00). Simpan kuitansi sebagai bukti.';

-- ---------- Jenis biaya ----------
insert into public.fee_types (id, code, name, billing_cycle, default_amount, description) values
  ('50000000-0000-0000-0000-000000000001', 'SPP', 'SPP', 'monthly', 350000, 'Sumbangan Pembinaan Pendidikan bulanan'),
  ('50000000-0000-0000-0000-000000000002', 'DPP', 'Uang Pembangunan', 'once', 2500000, 'Dana pengembangan sarana, sekali selama sekolah (boleh dicicil)'),
  ('50000000-0000-0000-0000-000000000003', 'SRG', 'Seragam', 'once', 750000, 'Paket seragam & atribut'),
  ('50000000-0000-0000-0000-000000000004', 'KGT', 'Kegiatan Tahunan', 'yearly', 500000, 'Kegiatan OSIS, ekstrakurikuler, study tour');

-- ---------- Tagihan siswa X IPA 1 ----------
-- SPP Juli–November 2026
insert into public.invoices (student_id, fee_type_id, period, title, amount, due_date)
select s.id, '50000000-0000-0000-0000-000000000001', to_char(m, 'YYYY-MM'),
  'SPP ' || (array['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'])[extract(month from m)::int] || ' ' || extract(year from m)::int,
  350000, (m + interval '9 days')::date
from public.profiles s
cross join generate_series('2026-07-01'::date, '2026-11-01'::date, interval '1 month') as m
where s.id in ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000006');

-- Uang pembangunan & kegiatan
insert into public.invoices (student_id, fee_type_id, period, title, amount, discount, due_date, note)
select s.id, '50000000-0000-0000-0000-000000000002', '', 'Uang Pembangunan', 2500000,
  case when s.id = '00000000-0000-0000-0000-000000000006' then 500000 else 0 end,
  '2026-12-31',
  case when s.id = '00000000-0000-0000-0000-000000000006' then 'Potongan beasiswa prestasi' end
from public.profiles s
where s.id in ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000006');

insert into public.invoices (student_id, fee_type_id, period, title, amount, due_date)
select s.id, '50000000-0000-0000-0000-000000000004', '2026/2027', 'Kegiatan Tahunan 2026/2027', 500000, '2026-09-30'
from public.profiles s
where s.id in ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000006');

-- Pembayaran: Andi lunas SPP Jul–Okt, Rina Jul–Agu, Dimas Juli.
insert into public.payments (invoice_id, amount, paid_at, method, received_by)
select i.id, i.amount, (to_date(i.period, 'YYYY-MM') + interval '5 days')::date,
  case when i.student_id = '00000000-0000-0000-0000-000000000004' then 'transfer' else 'cash' end,
  '00000000-0000-0000-0000-000000000001'
from public.invoices i
where i.fee_type_id = '50000000-0000-0000-0000-000000000001'
  and (
    (i.student_id = '00000000-0000-0000-0000-000000000004' and i.period <= '2026-10')
    or (i.student_id = '00000000-0000-0000-0000-000000000005' and i.period <= '2026-08')
    or (i.student_id = '00000000-0000-0000-0000-000000000006' and i.period = '2026-07')
  );

-- Uang pembangunan: Andi cicil 2x, Rina lunas; kegiatan: Andi & Rina lunas.
insert into public.payments (invoice_id, amount, paid_at, method, note, received_by)
select i.id, v.amount, v.paid_at, v.method, v.note, '00000000-0000-0000-0000-000000000001'
from (values
  ('00000000-0000-0000-0000-000000000004'::uuid, '50000000-0000-0000-0000-000000000002'::uuid, 1000000::numeric, '2026-07-15'::date, 'transfer', 'Cicilan 1'),
  ('00000000-0000-0000-0000-000000000004'::uuid, '50000000-0000-0000-0000-000000000002'::uuid, 500000::numeric, '2026-09-15'::date, 'transfer', 'Cicilan 2'),
  ('00000000-0000-0000-0000-000000000005'::uuid, '50000000-0000-0000-0000-000000000002'::uuid, 2500000::numeric, '2026-07-20'::date, 'cash', null),
  ('00000000-0000-0000-0000-000000000004'::uuid, '50000000-0000-0000-0000-000000000004'::uuid, 500000::numeric, '2026-08-10'::date, 'qris', null),
  ('00000000-0000-0000-0000-000000000005'::uuid, '50000000-0000-0000-0000-000000000004'::uuid, 500000::numeric, '2026-09-02'::date, 'cash', null)
) as v(student_id, fee_type_id, amount, paid_at, method, note)
join public.invoices i on i.student_id = v.student_id and i.fee_type_id = v.fee_type_id;

-- ---------- Gaji ----------
insert into public.salary_profiles (employee_id, base_salary, allowance, bank_name, bank_account) values
  ('00000000-0000-0000-0000-000000000008', 6500000, 2500000, 'BRI', '0123-01-111111-30-1'),
  ('00000000-0000-0000-0000-000000000009', 5500000, 1500000, 'BNI', '0222333444'),
  ('00000000-0000-0000-0000-000000000002', 4800000, 1000000, 'BRI', '0123-01-222222-30-2'),
  ('00000000-0000-0000-0000-000000000003', 4600000, 750000, 'Mandiri', '1330011223344'),
  ('00000000-0000-0000-0000-000000000001', 4200000, 500000, 'BRI', '0123-01-333333-30-3');

-- Oktober sudah dibayar, November masih draf.
insert into public.payrolls (employee_id, period, base_salary, allowance, bonus, deduction, status, paid_at, note)
select employee_id, '2026-10', base_salary, allowance, 0, round(base_salary * 0.02), 'paid', '2026-10-28', 'Potongan BPJS 2%'
from public.salary_profiles;
insert into public.payrolls (employee_id, period, base_salary, allowance, bonus, deduction, status, note)
select employee_id, '2026-11', base_salary, allowance,
  case when employee_id = '00000000-0000-0000-0000-000000000002' then 300000 else 0 end,
  round(base_salary * 0.02), 'draft', 'Potongan BPJS 2%'
from public.salary_profiles;

-- ---------- Kas masuk / keluar ----------
insert into public.cash_transactions (type, category, amount, transaction_date, description, reference, created_by) values
  ('income', 'Dana BOS', 150000000, '2026-07-15', 'Dana BOS tahap 1 tahun 2026', 'BOS-2026-T1', '00000000-0000-0000-0000-000000000001'),
  ('income', 'Sumbangan', 10000000, '2026-08-20', 'Sumbangan komite untuk renovasi perpustakaan', null, '00000000-0000-0000-0000-000000000001'),
  ('expense', 'Pembangunan', 35000000, '2026-09-10', 'Renovasi laboratorium IPA tahap 1', 'SPK-014/IX/2026', '00000000-0000-0000-0000-000000000001'),
  ('expense', 'Listrik & Air', 4500000, '2026-10-05', 'Tagihan listrik & PDAM Oktober', null, '00000000-0000-0000-0000-000000000001'),
  ('expense', 'ATK', 1250000, '2026-10-12', 'Kertas ujian & tinta printer', null, '00000000-0000-0000-0000-000000000001'),
  ('expense', 'Pemeliharaan', 2750000, '2026-11-03', 'Servis 6 unit AC ruang kelas', null, '00000000-0000-0000-0000-000000000001');

-- ---------- Laporan kendala ----------
insert into public.support_tickets (reporter_id, category, subject, description, status, response, handled_by, resolved_at, created_at) values
  ('00000000-0000-0000-0000-000000000002', 'data', 'Nilai PTS Fisika belum muncul',
   'Saya sudah input nilai PTS Fisika kelas X IPA 1 tapi di rapor siswa belum terlihat.', 'open', null, null, null, now() - interval '2 hours'),
  ('00000000-0000-0000-0000-000000000007', 'account', 'Lupa kata sandi',
   'Saya lupa kata sandi akun orang tua, mohon dibantu reset.', 'resolved',
   'Kata sandi sudah direset. Silakan login dengan sandi sementara yang dikirim wali kelas, lalu ganti di menu Profil.',
   '00000000-0000-0000-0000-000000000010', now() - interval '1 day', now() - interval '2 days');
