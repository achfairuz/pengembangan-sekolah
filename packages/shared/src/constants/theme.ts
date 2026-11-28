import type { Tone } from './labels';

/**
 * Design token bersama. Web memakai nilai yang sama lewat CSS variable
 * (lihat apps/web/src/app/globals.css), mobile memakainya langsung.
 */
export const colors = {
  primary: {
    50: '#eff6ff',
    100: '#dbeafe',
    200: '#bfdbfe',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
  },
  accent: {
    100: '#fef3c7',
    500: '#f59e0b',
    600: '#d97706',
  },
  gray: {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    900: '#0f172a',
  },
  white: '#ffffff',
  background: '#f8fafc',
  surface: '#ffffff',
  border: '#e2e8f0',
  text: '#0f172a',
  textMuted: '#64748b',
} as const;

export const toneColors: Record<Tone, { background: string; foreground: string }> = {
  neutral: { background: '#f1f5f9', foreground: '#475569' },
  primary: { background: '#dbeafe', foreground: '#1d4ed8' },
  success: { background: '#dcfce7', foreground: '#15803d' },
  warning: { background: '#fef3c7', foreground: '#b45309' },
  danger: { background: '#fee2e2', foreground: '#b91c1c' },
  info: { background: '#e0f2fe', foreground: '#0369a1' },
};

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, full: 999 } as const;
