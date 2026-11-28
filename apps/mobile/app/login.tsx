import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  GENERIC_APP_TITLE,
  colors,
  getErrorMessage,
  radius,
  validateSignIn,
  type FieldErrors,
  type SignInInput,
} from '@sekolah/shared';
import { authStore } from '@/lib/api';
import { useAuth } from '@/hooks/use-auth';
import { useSchoolSettings } from '@/hooks/use-school-settings';
import { AppText } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { Screen } from '@/components/ui/screen';
import { TextField } from '@/components/ui/text-field';

export default function LoginScreen() {
  const { error: sessionError } = useAuth();
  const { settings } = useSchoolSettings();
  const [form, setForm] = useState<SignInInput>({ email: '', password: '' });
  const [errors, setErrors] = useState<FieldErrors<SignInInput>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const update = (field: keyof SignInInput) => (value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async () => {
    const validation = validateSignIn(form);
    setErrors(validation.errors);
    if (!validation.isValid) return;

    setSubmitting(true);
    setSubmitError(null);
    try {
      // Navigasi otomatis lewat Stack.Protected setelah status menjadi authenticated.
      await authStore.signIn(form);
    } catch (error) {
      setSubmitError(getErrorMessage(error));
      setSubmitting(false);
    }
  };

  const message = submitError ?? sessionError;

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={styles.brand}>
        <View style={styles.logo}>
          <Ionicons name="school" size={36} color={colors.white} />
        </View>
        <AppText variant="title">{settings?.app_name ?? GENERIC_APP_TITLE}</AppText>
        {settings?.school_name && <AppText variant="caption">{settings.school_name}</AppText>}
      </View>

      <View style={styles.form}>
        <View>
          <AppText variant="heading">Selamat datang 👋</AppText>
          <AppText variant="caption">Masuk menggunakan akun yang diberikan sekolah.</AppText>
        </View>

        {message && (
          <View style={styles.alert} accessibilityRole="alert">
            <AppText variant="body" color="#b91c1c">
              {message}
            </AppText>
          </View>
        )}

        <TextField
          label="Email"
          value={form.email}
          onChangeText={update('email')}
          error={errors.email}
          placeholder="nama@sekolah.sch.id"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
          returnKeyType="next"
        />
        <View>
          <TextField
            label="Kata sandi"
            value={form.password}
            onChangeText={update('password')}
            error={errors.password}
            placeholder="••••••••"
            secureTextEntry={!showPassword}
            autoComplete="password"
            textContentType="password"
            returnKeyType="done"
            onSubmitEditing={submit}
            style={styles.passwordInput}
          />
          <Pressable
            onPress={() => setShowPassword((value) => !value)}
            style={styles.eye}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
          >
            <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.gray[400]} />
          </Pressable>
        </View>

        <Button title="Masuk" size="lg" onPress={submit} loading={submitting} />
        <AppText variant="caption" style={styles.center}>
          Lupa kata sandi? Hubungi admin atau wali kelas Anda.
        </AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  brand: { alignItems: 'center', gap: 4, marginTop: 32, marginBottom: 8 },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: colors.primary[700],
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  form: { gap: 16, backgroundColor: colors.white, borderRadius: radius.lg, padding: 20, borderWidth: 1, borderColor: colors.border },
  alert: { backgroundColor: '#fef2f2', borderColor: '#fecaca', borderWidth: 1, borderRadius: radius.sm, padding: 12 },
  passwordInput: { paddingRight: 44 },
  eye: { position: 'absolute', right: 14, top: 38 },
  center: { textAlign: 'center' },
});
