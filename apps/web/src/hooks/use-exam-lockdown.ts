'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { VIOLATION_REASONS } from '@sekolah/shared';

/** Jeda minimal antar pelanggaran agar satu aksi (blur + hidden) tidak terhitung dua kali. */
const DEBOUNCE_MS = 2500;

interface LockdownOptions {
  active: boolean;
  onViolation: (reason: string) => void;
}

/**
 * Mode ujian terkunci di browser:
 *  - meminta layar penuh, keluar layar penuh = pelanggaran
 *  - pindah tab / minimize / pindah jendela = pelanggaran
 *  - klik kanan, salin, potong, tempel, cetak, dan pilih teks diblokir
 *  - peringatan saat menutup / memuat ulang halaman
 * Browser tidak mengizinkan situs memblokir pindah tab sepenuhnya, jadi setiap
 * upaya keluar dicatat ke server dan melewati batas = jawaban dikumpulkan otomatis.
 */
export function useExamLockdown({ active, onViolation }: LockdownOptions) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const lastViolation = useRef(0);
  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;

  const report = useCallback((reason: string) => {
    const now = Date.now();
    if (now - lastViolation.current < DEBOUNCE_MS) return;
    lastViolation.current = now;
    onViolationRef.current(reason);
  }, []);

  const enterFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      // Beberapa browser (mis. Safari iPhone) tidak mendukung layar penuh; deteksi tab tetap berjalan.
    }
  }, []);

  useEffect(() => {
    if (!active) return;

    const onVisibility = () => document.visibilityState === 'hidden' && report(VIOLATION_REASONS.tabHidden);
    const onBlur = () => report(VIOLATION_REASONS.windowBlur);
    const onFullscreen = () => {
      const full = Boolean(document.fullscreenElement);
      setIsFullscreen(full);
      if (!full) report(VIOLATION_REASONS.fullscreenExit);
    };
    const block = (event: Event) => {
      const target = event.target as HTMLElement | null;
      // Ketik jawaban tetap boleh, tetapi tempel (paste) diblokir di mana pun.
      if (event.type === 'selectstart' && target?.closest('input, textarea')) return;
      event.preventDefault();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const combo = event.ctrlKey || event.metaKey;
      if ((combo && ['c', 'v', 'x', 'p', 's', 'u', 'a'].includes(key)) || key === 'f12' || key === 'printscreen') {
        if (!(combo && key === 'a' && (event.target as HTMLElement | null)?.closest('input, textarea'))) event.preventDefault();
      }
    };
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', onBlur);
    document.addEventListener('fullscreenchange', onFullscreen);
    window.addEventListener('beforeunload', onBeforeUnload);
    window.addEventListener('keydown', onKeyDown, true);
    for (const type of ['contextmenu', 'copy', 'cut', 'paste', 'selectstart', 'dragstart']) document.addEventListener(type, block);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('fullscreenchange', onFullscreen);
      window.removeEventListener('beforeunload', onBeforeUnload);
      window.removeEventListener('keydown', onKeyDown, true);
      for (const type of ['contextmenu', 'copy', 'cut', 'paste', 'selectstart', 'dragstart']) document.removeEventListener(type, block);
    };
  }, [active, report]);

  /** Keluar layar penuh setelah ujian selesai. */
  const exitFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
  }, []);

  /** iPhone Safari tidak mendukung layar penuh untuk halaman web. */
  const fullscreenSupported = typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

  return { isFullscreen, fullscreenSupported, enterFullscreen, exitFullscreen };
}
