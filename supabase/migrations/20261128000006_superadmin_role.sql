-- =====================================================================
-- Role Super Admin.
-- Dipisah dari migrasi berikutnya: nilai enum baru baru bisa dipakai
-- setelah transaksi yang menambahkannya di-commit.
-- =====================================================================
alter type public.user_role add value if not exists 'superadmin' before 'admin';
