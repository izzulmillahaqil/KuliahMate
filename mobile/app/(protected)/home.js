import { useState } from 'react';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { useAuth } from '../../src/auth/AuthProvider';
import { getApiError } from '../../src/auth/form-validation';
import { AppButton } from '../../src/components/AppButton';

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleLogout() {
    setSubmitting(true);
    setError('');
    try {
      await logout();
      router.replace('/login');
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View className="flex-1 justify-center bg-surface px-6">
      <View className="mx-auto w-full max-w-md rounded-card bg-white p-6 shadow-sm">
        <Text className="mb-2 text-2xl font-bold text-ink-900">Halo, {user?.fullName}</Text>
        <Text className="mb-7 text-base text-ink-600">Kamu sudah masuk ke KuliahMate.</Text>
        {error ? <Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{error}</Text> : null}
        <AppButton label="Kelola semester" onPress={() => router.push('/semesters')} />
        <View className="h-3" />
        <AppButton label="Kelola mata kuliah" variant="secondary" onPress={() => router.push('/courses')} />
        <View className="h-3" />
        <AppButton label="Jadwal kuliah" variant="secondary" onPress={() => router.push('/schedules')} />
        <View className="h-3" />
        <AppButton label="Tugas & ujian" variant="secondary" onPress={() => router.push('/tasks')} />
        <View className="h-3" />
        <AppButton label="Catatan kuliah" variant="secondary" onPress={() => router.push('/notes')} />
        <View className="h-3" />
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: submitting }}
          className="min-h-12 items-center justify-center rounded-xl border border-slate-200 bg-white"
          disabled={submitting}
          onPress={handleLogout}
        >
          <Text className="text-base font-semibold text-ink-900">
            {submitting ? 'Memproses...' : 'Keluar'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
