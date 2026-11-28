'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import { getErrorMessage, validateSignIn, type FieldErrors, type SignInInput } from '@sekolah/shared';
import { authActions, useAuth } from '@/hooks/use-auth';
import { ROUTES } from '@/lib/routes';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/form-field';
import { Alert } from '@/components/ui/feedback';

/** Hanya izinkan redirect internal agar tidak bisa disalahgunakan (open redirect). */
function getSafeRedirect(next: string | null): string {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : ROUTES.dashboard;
}

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { error: sessionError } = useAuth();
  const [form, setForm] = useState<SignInInput>({ email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<SignInInput>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (field: keyof SignInInput) => (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateSignIn(form);
    setErrors(validation.errors);
    if (!validation.isValid) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      await authActions.signIn(form);
      router.replace(getSafeRedirect(searchParams.get('next')));
      router.refresh();
    } catch (error) {
      setSubmitError(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  const message = submitError ?? sessionError;

  return (
    <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
      {message && <Alert>{message}</Alert>}

      <TextField
        label="Email"
        type="email"
        autoComplete="email"
        placeholder="nama@sekolah.sch.id"
        value={form.email}
        onChange={update('email')}
        error={errors.email}
        autoFocus
      />

      <div className="relative">
        <TextField
          label="Kata sandi"
          type={showPassword ? 'text' : 'password'}
          autoComplete="current-password"
          placeholder="••••••••"
          value={form.password}
          onChange={update('password')}
          error={errors.password}
          className="pr-10"
        />
        <button
          type="button"
          onClick={() => setShowPassword((value) => !value)}
          className="absolute right-2 top-8 rounded p-1 text-slate-400 hover:text-slate-600"
          aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
        >
          {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>

      <Button type="submit" size="lg" fullWidth loading={submitting}>
        Masuk
      </Button>

      <p className="text-center text-xs text-slate-500">Lupa kata sandi? Hubungi admin atau wali kelas Anda.</p>
    </form>
  );
}
