import { useEffect, useRef } from 'react';
import { AppState, BackHandler, Platform } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import {
  disableAppSwitcherProtectionAsync,
  enableAppSwitcherProtectionAsync,
  usePreventScreenCapture,
} from 'expo-screen-capture';
import { VIOLATION_REASONS } from '@sekolah/shared';

/**
 * Mode ujian terkunci di HP (dipakai hanya selama layar ujian terbuka):
 *  - tombol/gesture kembali diblokir
 *  - keluar ke aplikasi lain / home = pelanggaran (dicatat ke server)
 *  - screenshot & rekam layar diblokir, isi disamarkan di app switcher (iOS)
 *  - layar tetap menyala
 */
export function useExamLockdown(onViolation: (reason: string) => void) {
  const onViolationRef = useRef(onViolation);
  onViolationRef.current = onViolation;

  useKeepAwake('exam');
  usePreventScreenCapture('exam');

  useEffect(() => {
    if (Platform.OS === 'ios') void enableAppSwitcherProtectionAsync(0.9).catch(() => undefined);

    const back = BackHandler.addEventListener('hardwareBackPress', () => true);
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'background') onViolationRef.current(VIOLATION_REASONS.appBackground);
    });

    return () => {
      back.remove();
      appState.remove();
      if (Platform.OS === 'ios') void disableAppSwitcherProtectionAsync().catch(() => undefined);
    };
  }, []);
}
