export class AppError extends Error {
  readonly code?: string;

  constructor(message: string, code?: string) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

interface ErrorLike {
  message: string;
  code?: string | null;
}

interface ResultLike<T> {
  data: T | null;
  error: ErrorLike | null;
}

const MESSAGE_TRANSLATIONS: Record<string, string> = {
  'Invalid login credentials': 'Email atau kata sandi salah.',
  'Email not confirmed': 'Email belum dikonfirmasi.',
  'User is banned': 'Akun Anda diblokir. Hubungi admin sekolah.',
  'Failed to fetch': 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
  'Network request failed': 'Tidak dapat terhubung ke server. Periksa koneksi internet Anda.',
  'New password should be different from the old password.': 'Kata sandi baru harus berbeda dari yang lama.',
};

const CODE_TRANSLATIONS: Record<string, string> = {
  '23505': 'Data yang sama sudah ada.',
  '23503': 'Data terkait tidak ditemukan.',
  '42501': 'Anda tidak memiliki akses untuk melakukan aksi ini.',
  PGRST116: 'Data tidak ditemukan.',
};

function translate(error: ErrorLike): string {
  // Hapus data yang masih dipakai tabel lain (mis. jenis biaya yang sudah ditagihkan).
  if (error.code === '23503' && /still referenced|violates foreign key constraint .* on table/i.test(error.message) && /delete/i.test(error.message)) {
    return 'Data masih dipakai di data lain sehingga tidak bisa dihapus.';
  }
  // Pesan yang sengaja ditulis di fungsi database (raise exception) sudah berbahasa Indonesia.
  if (error.code === '42501' && /^(Hanya|Akun|Tindakan|Anda)/.test(error.message)) return error.message;
  const byCode = error.code ? CODE_TRANSLATIONS[error.code] : undefined;
  return byCode ?? MESSAGE_TRANSLATIONS[error.message] ?? error.message;
}

export function toAppError(error: ErrorLike): AppError {
  return new AppError(translate(error), error.code ?? undefined);
}

/** Pesan error yang aman ditampilkan ke pengguna. */
export function getErrorMessage(error: unknown, fallback = 'Terjadi kesalahan. Silakan coba lagi.'): string {
  if (error instanceof AppError) return error.message;
  if (error instanceof Error) return translate(error);
  return fallback;
}

/** Ambil `data` dari response Supabase, lempar AppError bila gagal atau kosong. */
export function unwrap<R extends ResultLike<unknown>>(result: R): NonNullable<R['data']> {
  if (result.error) throw toAppError(result.error);
  if (result.data === null || result.data === undefined) throw new AppError('Data tidak ditemukan.', 'NOT_FOUND');
  return result.data as NonNullable<R['data']>;
}

/** Sama seperti `unwrap`, tetapi mengizinkan data kosong (`maybeSingle`). */
export function unwrapMaybe<R extends ResultLike<unknown>>(result: R): NonNullable<R['data']> | null {
  if (result.error) throw toAppError(result.error);
  return (result.data ?? null) as NonNullable<R['data']> | null;
}

/** Untuk operasi tanpa data balikan (update / delete / upsert). */
export function assertOk(result: { error: ErrorLike | null }): void {
  if (result.error) throw toAppError(result.error);
}
