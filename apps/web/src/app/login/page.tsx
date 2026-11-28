import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Award, CalendarDays, Megaphone } from 'lucide-react';
import { LoginForm } from '@/components/features/auth/login-form';
import { SchoolBrand, SchoolCopyright } from '@/components/features/school/school-brand';

export const metadata: Metadata = { title: 'Masuk' };

const HIGHLIGHTS = [
  { icon: CalendarDays, text: 'Jadwal pelajaran & tugas dalam satu tempat' },
  { icon: Award, text: 'Pantau nilai dan kehadiran secara langsung' },
  { icon: Megaphone, text: 'Pengumuman sekolah tanpa ketinggalan' },
];

export default function LoginPage() {
  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-primary-700 to-primary-900 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <SchoolBrand tone="dark" />

        <div>
          <h1 className="max-w-md text-4xl font-bold leading-tight">Belajar lebih teratur, sekolah lebih terhubung.</h1>
          <ul className="mt-8 space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-primary-50">
                <span className="flex size-9 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="size-5" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <SchoolCopyright />
        <div className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-white/5" aria-hidden />
        <div className="pointer-events-none absolute -bottom-32 right-12 size-72 rounded-full bg-accent-500/10" aria-hidden />
      </section>

      <section className="flex items-center justify-center px-4 py-12 sm:px-8">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <SchoolBrand />
          </div>
          <h2 className="text-2xl font-bold text-slate-900">Selamat datang 👋</h2>
          <p className="mt-1 text-sm text-slate-500">Masuk menggunakan akun yang diberikan sekolah.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </section>
    </div>
  );
}
