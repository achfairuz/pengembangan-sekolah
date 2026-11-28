# Sekolahku — Aplikasi Sekolah (Web + Mobile + Supabase)

Monorepo aplikasi sekolah: **web Next.js** dan **mobile React Native (Expo)** yang langsung terhubung ke
**Supabase lewat SDK**. Tidak ada backend: keamanan data dijaga oleh **Row Level Security (RLS)** di database.

## Fitur

| Fitur | Siswa / Orang Tua | Guru / Admin |
|---|---|---|
| Login & sesi | Email + kata sandi, sesi tersimpan | sama |
| Beranda | Sapaan, statistik (kehadiran, rata-rata nilai, tugas aktif), jadwal hari ini, pengumuman, menu cepat | Statistik mengajar, jadwal mengajar hari ini |
| Jadwal | Jadwal kelas per hari, sesi yang sedang berlangsung ditandai | Jadwal mengajar (admin: pilih kelas) |
| Tugas | Daftar tugas aktif & lewat tenggat | Buat / hapus tugas |
| Absensi | Rekap % kehadiran + riwayat | Input absensi per kelas & tanggal (tandai semua hadir) |
| Nilai (KHS) | Rincian per jenis penilaian (kuis, UH, tugas, praktik, PTS, PAS) + nilai akhir berbobot | Input nilai satu kelas per jenis penilaian |
| Rapor | Rapor semester (nilai akhir, predikat, tuntas KKM, absensi, catatan wali kelas), bisa dicetak; tampil setelah diterbitkan | Tulis catatan wali kelas, terbitkan / batalkan (web) |
| Pengumuman | Kategori (umum, akademik, kegiatan, penting, libur), sesuai audiens | Buat / hapus; kategori **Libur** khusus admin & otomatis masuk kalender |
| Kalender | Agenda libur, ujian, kegiatan; jadwal menandai hari libur | Admin: tambah / ubah / hapus agenda |
| Struktur Sekolah | Bagan Kepala Sekolah → Wakasek → koordinator | Admin: atur jabatan & pejabat |
| Keuangan | Tagihan SPP / pembangunan / dll + riwayat bayar & kuitansi (siswa/ortu); slip gaji (guru) | Menu Keuangan (lihat di bawah) |
| Bantuan | Lapor kendala & lihat tanggapan | Super admin menangani |
| Profil | Ubah nama & telepon, ganti kata sandi, keluar | sama |

**Menu Administrasi (admin, web):** Data Kelas (wali kelas), Data Siswa (+ akun, kelas, NIS), Guru & Staf (+ akun, NIP,
mapel diampu), Orang Tua (+ akun, tautan anak), Mapel & Penilaian (KKM, jenis penilaian & bobot, predikat), Kelola Jadwal,
Pengaturan (identitas sekolah, tahun ajaran & semester aktif). Admin juga bisa reset sandi dan menghapus akun.

**Menu Keuangan (admin & super admin, web):**

| Menu | Isi |
|---|---|
| Ringkasan Keuangan | Pemasukan, pengeluaran, saldo, tunggakan per rentang bulan; per kategori; **Buku Kas** otomatis (pembayaran siswa + gaji dibayar + kas manual), ekspor Excel |
| Tagihan & Pembayaran | Buat tagihan massal (mis. SPP Juli–Desember satu kelas, uang pembangunan), potongan/beasiswa, catat cicilan / pelunasan, **kuitansi** bernomor otomatis (cetak), filter & ekspor Excel |
| Jenis Biaya | SPP (bulanan), Uang Pembangunan (sekali, bisa dicicil), Seragam, Kegiatan (tahunan), dll + nominal default |
| Gaji Pegawai | Data gaji tetap per guru/staf, draf gaji bulanan otomatis, bonus & potongan, tandai dibayar, **slip gaji** (cetak) |
| Kas Masuk / Keluar | Dana BOS, sumbangan, biaya pembangunan, listrik, ATK, dll |

Database menolak pembayaran melebihi sisa tagihan; guru tidak bisa melihat keuangan siswa; pegawai hanya melihat slip gajinya sendiri.

**Menu Super Admin (web):** Semua Akun (ubah role, **blokir/buka blokir** dengan alasan, reset sandi, keluarkan paksa dari semua
perangkat, hapus), Akun Admin (tambah/kelola admin — admin biasa tidak bisa membuat/mengubah akun admin), Laporan Kendala (tanggapi
laporan dari menu Bantuan), Log Aktivitas (jejak akun, pengaturan, dan setiap perubahan data keuangan). Super admin juga memiliki
semua hak admin. Akun yang diblokir tidak bisa login, sesinya diputus, dan kehilangan semua hak akses di RLS.

Akun dibuat lewat fungsi database `admin_create_user` (RPC, hanya admin), jadi tetap tanpa backend terpisah.
Orang tua dengan lebih dari satu anak bisa berpindah anak lewat pilihan di Beranda/Absensi/Nilai/Rapor.

### Kuis & ujian online (CBT)

- **Kuis / Ulangan Harian** dibuat guru. **Ujian** (PTS/PAS) dibuat admin, yang menunjuk guru penyusun soal.
- Jenis soal: pilihan ganda (PG), pilihan ganda kompleks (PGK), benar/salah (BS), isian singkat (ISIAN, boleh beberapa
  alternatif jawaban), esai (ESAI, dinilai manual guru).
- Urutan soal & pilihan **diacak per siswa** di server; bisa mengambil N soal acak dari bank soal.
- **Kunci jawaban** disimpan di tabel terpisah yang tidak bisa dibaca siswa; penilaian dilakukan di database.
- Guru: tambah soal manual, **import CSV / Excel (.xlsx) / tempel dari spreadsheet** (ada template), cetak kunci jawaban,
  lihat hasil, koreksi esai, reset sesi siswa, kirim nilai ke KHS/rapor.
- Mode terkunci: web = layar penuh, pindah tab/jendela dicatat, salin-tempel diblokir; HP = tombol kembali diblokir,
  keluar aplikasi dicatat, screenshot diblokir. Melewati batas pelanggaran → jawaban otomatis dikumpulkan.

**Format import soal** (baris pertama = header, urutan kolom bebas):

| Kolom | Wajib | Isi |
|---|---|---|
| `tipe` | Ya | `PG`, `PGK`, `BS`, `ISIAN`, `ESAI` |
| `pertanyaan` | Ya | Teks soal |
| `opsi_a` … `opsi_e` | PG/PGK | Minimal 2 pilihan |
| `kunci` | Kecuali ESAI | PG: `B` · PGK: `A,C` · BS: `BENAR`/`SALAH` · ISIAN: `56\|lima puluh enam` |
| `poin` | - | Angka > 0, default 1 |
| `pembahasan` | - | Pembahasan / pedoman penilaian esai (hanya guru) |

Excel: sheet pertama dibaca. CSV: pemisah koma atau titik koma, UTF-8. Maksimal 300 soal per import.

### Upgrade database yang sudah berjalan

```bash
node scripts/build-cloud-sql.mjs --from=20261127000004 --seeds=seed_extra.sql --out=cloud-upgrade.sql
```
Tempel `supabase/dist/cloud-upgrade.sql` di SQL Editor lalu Run (sekali saja). Setiap file dibungkus transaksinya sendiri
(nilai enum baru seperti role `superadmin` harus di-commit sebelum dipakai).

| Database Anda sudah sampai | Jalankan |
|---|---|
| Migrasi 4 (belum ada ujian) | `supabase/dist/cloud-upgrade-ujian-keuangan.sql` (ujian + super admin + keuangan) |
| Migrasi 5 (ujian sudah ada) | `supabase/dist/cloud-upgrade-keuangan.sql` |

## Struktur

```
apps/
  web/        Next.js 15 (App Router) + Tailwind v4
  mobile/     Expo SDK 58 + Expo Router
packages/
  shared/     Dipakai kedua aplikasi (TypeScript murni, tanpa React)
    types/        Tipe database (format `supabase gen types`) + tipe domain
    services/     Akses data via Supabase SDK (createSchoolApi)
    state/        Auth store framework-agnostic + viewer scope
    queries.ts    Query key & query options TanStack Query
    lib/          Util tanggal, nilai, absensi, jadwal
    constants/    Label, menu navigasi, design token
    validation.ts / permissions.ts
supabase/
  migrations/  Skema + RLS
  seed.sql     Data contoh
```

**Prinsip reusable:** semua logika bisnis (akses data, validasi, izin, format, auth, menu) ada di
`packages/shared`. Aplikasi web & mobile hanya berisi UI dan cara membuat Supabase client
(cookie di web, AsyncStorage di mobile).

## Menjalankan secara lokal

Prasyarat: Node.js 20+, **Docker Desktop** (untuk Supabase lokal).

```bash
npm install

# 1. Database lokal
npm run db:start          # jalankan Supabase lokal (migrasi + seed otomatis)
npm run db:status         # salin "API URL" dan publishable/anon key

# 2. Environment
#   apps/web/.env.local     <- dari apps/web/.env.example
#   apps/mobile/.env        <- dari apps/mobile/.env.example

# 3. Jalankan
npm run dev:web           # http://localhost:3000
npm run dev:mobile        # scan QR dengan Expo Go
```

> Mobile di emulator Android: pakai `http://10.0.2.2:54321`. HP fisik: pakai IP laptop di jaringan yang sama.

### Akun contoh dari seed (kata sandi sementara `password123`, segera ganti)

| Email | Role |
|---|---|
| superadmin@sekolah.test | Super Admin |
| admin@sekolah.test | Admin |
| guru@sekolah.test, guru2@sekolah.test | Guru |
| siswa@sekolah.test, siswa2@..., siswa3@... | Siswa (X IPA 1) |
| ortu@sekolah.test | Orang tua (anak: Andi Pratama) |

### Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm run db:reset` | Ulang database dari migrasi + seed |
| `npm run db:types` | Regenerasi `packages/shared/src/types/database.ts` dari skema |
| `npm run typecheck` | Cek tipe semua package |
| `npm run build:web` | Build produksi web |

## Supabase cloud

1. Isi `apps/web/.env.local` dan `apps/mobile/.env` dengan URL + publishable key project.
2. `node scripts/build-cloud-sql.mjs` → buka Dashboard → SQL Editor, tempel isi `supabase/dist/cloud-setup.sql`, Run.
   (pakai `--no-seed` bila tidak ingin data contoh). Alternatif CLI: `npx supabase@2 link` lalu `npx supabase@2 db push`.
3. Matikan pendaftaran publik: Dashboard → Authentication → Sign In / Providers → nonaktifkan "Allow new users to sign up".
4. Tes otomatis end-to-end (akun diberikan lewat env, tidak ada di kode):
   ```bash
   SMOKE_PASSWORD=... SMOKE_ADMIN=... SMOKE_TEACHER=... SMOKE_STUDENT=... SMOKE_PARENT=... SMOKE_SUPERADMIN=... npx tsx scripts/smoke-test.ts
   ```

### Mengelola data (tanpa hardcode di aplikasi)

| Data | Tempat |
|---|---|
| Nama aplikasi, nama sekolah, kontak, **tahun ajaran & semester aktif** | tabel `school_settings` (1 baris) |
| Akun | Dashboard → Authentication → Add user; isi **app_metadata** `{"role": "teacher"}` (admin/teacher/student/parent) dan user_metadata `{"full_name": "..."}` |
| Kelas siswa, NIS/NIP | tabel `profiles` (`class_id`, `identity_number`) |
| Relasi orang tua ↔ anak | tabel `parent_students` |
| Kelas, mapel, jadwal | tabel `classes`, `subjects`, `schedules` |
## Catatan keamanan

- Semua tabel memakai RLS. Siswa hanya melihat data dirinya/kelasnya, orang tua hanya data anaknya,
  pengumuman difilter per audiens, dan hanya guru/admin yang bisa menulis absensi/nilai/tugas.
- Pengguna non-admin tidak bisa mengubah `role`, `class_id`, dan NIS/NIP-nya (dijaga trigger).
- Tabel `profiles` bisa dibaca semua pengguna login (untuk menampilkan nama guru/penulis). Jika nomor telepon
  perlu dirahasiakan, pindahkan ke tabel terpisah atau buat view publik.
