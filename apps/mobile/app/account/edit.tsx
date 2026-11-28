import { useState } from 'react';
import { router } from 'expo-router';
import { validateProfileUpdate, type FieldErrors, type ProfileUpdateInput } from '@sekolah/shared';
import { api, authStore } from '@/lib/api';
import { useProfile } from '@/hooks/use-auth';
import { useSchoolMutation } from '@/hooks/use-school-mutation';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';

export default function EditProfileScreen() {
  const profile = useProfile();
  const [form, setForm] = useState<ProfileUpdateInput>({ fullName: profile.full_name, phone: profile.phone ?? '' });
  const [errors, setErrors] = useState<FieldErrors<ProfileUpdateInput>>({});

  const save = useSchoolMutation<ProfileUpdateInput>({
    mutationFn: (input) => api.profiles.update(profile.id, input),
    successMessage: 'Profil berhasil diperbarui.',
    onSuccess: () => {
      void authStore.refreshProfile();
      router.back();
    },
  });

  const submit = () => {
    const validation = validateProfileUpdate(form);
    setErrors(validation.errors);
    if (validation.isValid) save.mutate(form);
  };

  return (
    <Screen footer={<Button title="Simpan Perubahan" size="lg" onPress={submit} loading={save.isPending} />}>
      <TextField
        label="Nama lengkap"
        value={form.fullName}
        onChangeText={(fullName) => setForm({ ...form, fullName })}
        error={errors.fullName}
        autoCapitalize="words"
        returnKeyType="next"
      />
      <TextField
        label="Nomor telepon"
        keyboardType="phone-pad"
        placeholder="08xxxxxxxxxx"
        value={form.phone}
        onChangeText={(phone) => setForm({ ...form, phone })}
        error={errors.phone}
        returnKeyType="done"
        onSubmitEditing={submit}
      />
      <AppText variant="caption">Kelas, role, NIS/NIP, dan email hanya dapat diubah oleh admin sekolah.</AppText>
    </Screen>
  );
}
