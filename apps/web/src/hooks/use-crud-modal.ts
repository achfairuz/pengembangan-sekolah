'use client';

import { useCallback, useState } from 'react';

/** State modal tambah/ubah yang dipakai semua halaman kelola data. */
export function useCrudModal<T>() {
  const [state, setState] = useState<{ open: boolean; item: T | null }>({ open: false, item: null });

  return {
    open: state.open,
    /** Data yang sedang diubah; null berarti mode tambah. */
    editing: state.item,
    openCreate: useCallback(() => setState({ open: true, item: null }), []),
    openEdit: useCallback((item: T) => setState({ open: true, item }), []),
    close: useCallback(() => setState({ open: false, item: null }), []),
  };
}

/** Konfirmasi sebelum aksi berbahaya (hapus, reset sandi). */
export function confirmAction(message: string): boolean {
  return window.confirm(message);
}
