import { useState } from 'react';
import { router } from 'expo-router';
import { MIN_PASSWORD_LENGTH, validatePassword, type FieldErrors, type PasswordInput } from '@sekolah/shared';
import { api } from '@/lib/api';
import { useSchoolMutation } from '@/hooks/use-school-mutation';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';

export default function ChangePasswordScreen() {
  const [form, setForm] = useState<PasswordInput>({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState<FieldErrors<PasswordInput>>({});

  const save = useSchoolMutation<string>({
    mutationFn: (password) => api.auth.updatePassword(password),
    successMessage: 'Kata sandi berhasil diganti.',
    onSuccess: () => router.back(),
  });

  const submit = () => {
    const validation = validatePassword(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form.password);
  };

  return (
    <Screen footer={<Button title="Ganti Kata Sandi" size="lg" onPress={submit} loading={save.isPending} />}>
      <AppText variant="body">Gunakan minimal {MIN_PASSWORD_LENGTH} karakter yang sulit ditebak, jangan bagikan ke siapa pun.</AppText>
      <TextField
        label="Kata sandi baru"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.password}
        onChangeText={(password) => setForm({ ...form, password })}
        error={errors.password}
      />
      <TextField
        label="Ulangi kata sandi"
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
        value={form.confirmPassword}
        onChangeText={(confirmPassword) => setForm({ ...form, confirmPassword })}
        error={errors.confirmPassword}
        onSubmitEditing={submit}
      />
    </Screen>
  );
}
