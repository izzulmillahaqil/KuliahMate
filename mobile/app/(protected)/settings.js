import { useState } from 'react';
import { router } from 'expo-router';
import { Text, View, ScrollView } from 'react-native';
import { AppButton } from '../../src/components/AppButton';
import { getApiError } from '../../src/auth/form-validation';
import { useAuth } from '../../src/auth/AuthProvider';

export default function SettingsScreen() {
  const { logout } = useAuth(); const [error, setError] = useState(''); const [submitting, setSubmitting] = useState(false);
  async function handleLogout() { setSubmitting(true); setError(''); try { await logout(); router.replace('/login'); } catch (e) { setError(getApiError(e)); } finally { setSubmitting(false); } }
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-2xl px-4 py-6">
    <Text className="mb-1 text-3xl font-bold text-ink-900">Pengaturan</Text><Text className="mb-6 text-sm text-ink-600">Preferensi dan keamanan akun.</Text>
    <View className="mb-5 rounded-card bg-white p-5 shadow-sm"><Text className="mb-4 text-lg font-bold text-ink-900">Preferensi aplikasi</Text><View className="mb-4 flex-row items-center justify-between border-b border-slate-100 pb-4"><View><Text className="font-semibold text-ink-900">Bahasa</Text><Text className="mt-1 text-sm text-ink-600">Bahasa Indonesia</Text></View><Text className="text-xs font-semibold text-brand-700">Saat ini</Text></View><View className="mb-4 flex-row items-center justify-between border-b border-slate-100 pb-4"><View><Text className="font-semibold text-ink-900">Tema</Text><Text className="mt-1 text-sm text-ink-600">Terang</Text></View><Text className="text-xs font-semibold text-brand-700">Saat ini</Text></View><View className="flex-row items-center justify-between"><View><Text className="font-semibold text-ink-900">Warna utama</Text><Text className="mt-1 text-sm text-ink-600">Biru akademik</Text></View><View className="h-7 w-7 rounded-full border border-blue-100 bg-brand-500" accessibilityLabel="Warna biru" /></View></View>
    <View className="mb-5 rounded-card bg-white p-5 shadow-sm"><Text className="mb-2 text-lg font-bold text-ink-900">Keamanan akun</Text><Text className="mb-4 text-sm leading-6 text-ink-600">Keluar akan mengakhiri sesi KuliahMate di perangkat ini.</Text><AppButton label={submitting ? 'Memproses...' : 'Keluar dari akun'} variant="danger" disabled={submitting} onPress={handleLogout} /></View>
    {error ? <Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{error}</Text> : null}
    <Text className="text-center text-xs text-ink-400">KuliahMate · Asisten akademik</Text>
  </ScrollView>;
}
