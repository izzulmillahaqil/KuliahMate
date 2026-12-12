import { useState } from 'react';
import { Link, router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { AuthField } from '../../src/components/AuthField';
import { useAuth } from '../../src/auth/AuthProvider';
import { getApiError, validateEmail, validatePassword } from '../../src/auth/form-validation';

export default function LoginScreen() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    const nextErrors = {
      email: validateEmail(email),
      password: validatePassword(password),
    };
    setErrors(nextErrors);
    setFormError('');
    if (Object.values(nextErrors).some(Boolean)) return;

    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      router.replace('/home');
    } catch (error) {
      setFormError(getApiError(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="flex-grow justify-center px-6 py-10">
        <View className="mx-auto w-full max-w-md rounded-card bg-white p-6 shadow-sm">
          <Text className="mb-2 text-3xl font-bold text-ink-900">Selamat datang</Text>
          <Text className="mb-7 text-base text-ink-600">Masuk ke akun KuliahMate kamu.</Text>
          <AuthField
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="nama@kampus.ac.id"
            keyboardType="email-address"
            textContentType="emailAddress"
            error={errors.email}
          />
          <AuthField
            label="Kata sandi"
            value={password}
            onChangeText={setPassword}
            placeholder="Masukkan kata sandi"
            secureTextEntry
            textContentType="password"
            error={errors.password}
          />
          {formError ? <Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{formError}</Text> : null}
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: submitting }}
            className={`min-h-12 items-center justify-center rounded-xl ${submitting ? 'bg-brand-100' : 'bg-brand-500 active:bg-brand-600'}`}
            disabled={submitting}
            onPress={handleSubmit}
          >
            <Text className={`text-base font-semibold ${submitting ? 'text-brand-700' : 'text-white'}`}>
              {submitting ? 'Memproses...' : 'Masuk'}
            </Text>
          </Pressable>
          <View className="mt-6 flex-row justify-center">
            <Text className="text-sm text-ink-600">Belum punya akun? </Text>
            <Link href="/register" asChild>
              <Pressable accessibilityRole="link" className="min-h-11 justify-center"><Text className="text-sm font-semibold text-brand-600">Daftar</Text></Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
