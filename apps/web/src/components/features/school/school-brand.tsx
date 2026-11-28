'use client';

import { GraduationCap } from 'lucide-react';
import { GENERIC_APP_TITLE } from '@sekolah/shared';
import { useSchoolSettings } from '@/hooks/use-school-settings';
import { cn } from '@/lib/cn';

interface SchoolBrandProps {
  /** `light` untuk latar terang, `dark` untuk latar biru (halaman login). */
  tone?: 'light' | 'dark';
  size?: 'sm' | 'md';
  showSchool?: boolean;
}

/** Logo + nama aplikasi & sekolah dari tabel school_settings. */
export function SchoolBrand({ tone = 'light', size = 'md', showSchool = true }: SchoolBrandProps) {
  const { settings, isLoading } = useSchoolSettings();
  const dark = tone === 'dark';

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          'flex shrink-0 items-center justify-center rounded-xl',
          size === 'sm' ? 'size-8' : 'size-10',
          dark ? 'bg-white/15 text-white' : 'bg-primary-700 text-white',
        )}
      >
        <GraduationCap className={size === 'sm' ? 'size-5' : 'size-6'} />
      </div>
      {isLoading ? (
        <div className="space-y-1.5" aria-hidden>
          <div className={cn('h-3.5 w-24 animate-pulse rounded', dark ? 'bg-white/20' : 'bg-slate-200')} />
          {showSchool && <div className={cn('h-3 w-32 animate-pulse rounded', dark ? 'bg-white/10' : 'bg-slate-100')} />}
        </div>
      ) : (
        <div className="min-w-0">
          <p className={cn('truncate font-bold', dark ? 'text-lg text-white' : 'text-slate-900')}>
            {settings?.app_name ?? GENERIC_APP_TITLE}
          </p>
          {showSchool && settings?.school_name && (
            <p className={cn('truncate text-xs', dark ? 'text-primary-100' : 'text-slate-500')}>{settings.school_name}</p>
          )}
        </div>
      )}
    </div>
  );
}

export function SchoolCopyright() {
  const { settings } = useSchoolSettings();
  if (!settings) return null;
  return (
    <p className="text-sm text-primary-200">
      © {new Date().getFullYear()} {settings.school_name}
    </p>
  );
}
