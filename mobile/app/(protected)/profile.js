import { useMemo } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton } from '../../src/components/AppButton';
import { useAuth } from '../../src/auth/AuthProvider';

export default function ProfileScreen() {
  const { user } = useAuth();
  const initials = useMemo(() => (user?.fullName || 'KM').trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join(''), [user?.fullName]);
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-2xl px-4 py-6">
    <Text className="mb-1 text-3xl font-bold text-ink-900">Profil</Text><Text className="mb-6 text-sm text-ink-600">Informasi akun KuliahMate.</Text>
    <View className="mb-5 items-center rounded-card bg-white px-6 py-8 shadow-sm"><View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-brand-100"><Text className="text-2xl font-bold text-brand-700">{initials}</Text></View><Text className="text-xl font-bold text-ink-900">{user?.fullName || 'Nama tidak tersedia'}</Text><Text className="mt-1 text-sm text-ink-600">{user?.email || 'Email tidak tersedia'}</Text></View>
    <View className="mb-5 rounded-card bg-white p-5 shadow-sm"><Text className="mb-3 text-lg font-bold text-ink-900">Informasi akun</Text><Text className="text-xs font-semibold uppercase text-ink-600">Nama lengkap</Text><Text className="mb-4 mt-1 text-base text-ink-900">{user?.fullName || '—'}</Text><Text className="text-xs font-semibold uppercase text-ink-600">Email</Text><Text className="mt-1 text-base text-ink-900">{user?.email || '—'}</Text></View>
    <Pressable accessibilityRole="link" className="mb-4 min-h-11 justify-center self-start" onPress={() => router.push('/settings')}><Text className="font-semibold text-brand-700">Buka pengaturan</Text></Pressable>
    <AppButton label="Kelola semester" variant="secondary" onPress={() => router.push('/semesters')} />
  </ScrollView>;
}
