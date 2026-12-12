import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useFocusEffect, router } from 'expo-router';
import { AppButton } from '../../src/components/AppButton';
import { api } from '../../src/lib/api';
import { getApiError } from '../../src/auth/form-validation';

function formatDayDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
}

export default function StatisticsScreen() {
  const [statistics, setStatistics] = useState(null); const [summary, setSummary] = useState(null); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [stats, totals] = await Promise.all([api.get('/dashboard/statistics'), api.get('/dashboard/summary')]); setStatistics(stats.data.data.statistics); setSummary(totals.data.data.summary); } catch (e) { setError(getApiError(e)); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const activity = statistics?.activity ?? []; const maxSessions = Math.max(1, ...activity.map((d) => d.sessionCount));
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-4xl px-4 py-6">
    <Text className="mb-1 text-3xl font-bold text-ink-900">Statistik akademik</Text><Text className="mb-6 text-sm text-ink-600">Ringkasan progres dan aktivitas belajar dari datamu.</Text>
    {loading && !summary ? <View className="rounded-card bg-white p-6"><Text className="text-center text-ink-600">Memuat statistik...</Text></View> : null}
    {error ? <View className="rounded-card bg-white p-5"><Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{error}</Text><AppButton label="Coba lagi" onPress={load} /></View> : null}
    {summary ? <>
      <View className="mb-5 flex-row flex-wrap justify-between">
        {[['Mata kuliah', summary.totalCourses], ['Tugas selesai', summary.completedTasks], ['Belum selesai', summary.pendingTasks], ['Terlambat', summary.overdueTasks]].map(([label, value]) => <View key={label} className="mb-3 w-[48.5%] rounded-2xl bg-white p-4 shadow-sm"><Text className="text-xs text-ink-600">{label}</Text><Text className="mt-1 text-2xl font-bold text-ink-900">{value}</Text></View>)}
      </View>
      <View className="mb-5 rounded-card bg-white p-5 shadow-sm"><View className="mb-3 flex-row items-center justify-between"><Text className="font-semibold text-ink-900">Persentase tugas selesai</Text><Text className="text-xl font-bold text-brand-700">{summary.assignmentCompletionPercentage}%</Text></View><View className="h-3 overflow-hidden rounded-full bg-slate-100"><View style={{ width: `${summary.assignmentCompletionPercentage}%`, height: '100%', backgroundColor: '#2563EB' }} /></View></View>
      <View className="mb-5 rounded-card bg-white p-5 shadow-sm"><Text className="mb-1 text-xl font-bold text-ink-900">Aktivitas belajar</Text><Text className="mb-5 text-sm text-ink-600">Jumlah sesi belajar dalam tujuh hari terakhir.</Text>
        {activity.some((d) => d.sessionCount > 0) ? <><View className="h-44 flex-row items-end justify-between gap-2">{activity.map((day) => <View key={day.date} className="flex-1 items-center"><Text className="mb-1 text-xs text-ink-600">{day.sessionCount || ''}</Text><View className="w-3/5 rounded-t-lg bg-brand-500" style={{ height: day.sessionCount ? Math.max(8, (day.sessionCount / maxSessions) * 112) : 3 }} /><Text className="mt-2 text-[10px] font-medium text-ink-600">{day.dayName.slice(0, 3)}</Text><Text className="text-[10px] text-ink-400">{formatDayDate(day.date)}</Text></View>)}</View><Text className="mt-4 text-center text-xs text-ink-600">Total durasi tercatat: {activity.reduce((sum, d) => sum + d.studyMinutes, 0)} menit</Text></> : <Text className="rounded-xl bg-surface px-4 py-7 text-center text-sm text-ink-600">Belum ada aktivitas belajar untuk ditampilkan.</Text>}
      </View>
    </> : null}
    <Pressable accessibilityRole="link" className="min-h-11 self-start justify-center" onPress={() => router.push('/home')}><Text className="font-semibold text-brand-700">Kembali ke beranda</Text></Pressable>
  </ScrollView>;
}
