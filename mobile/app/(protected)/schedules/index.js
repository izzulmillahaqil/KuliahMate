import { useCallback, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppButton } from '../../../src/components/AppButton';
import { DAY_NAMES } from '../../../src/components/ScheduleForm';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

function ScheduleCard({ schedule, compact = false, onPress }) {
  return <Pressable accessibilityRole="link" onPress={onPress} className="mb-3 overflow-hidden rounded-xl bg-white shadow-sm">
    <View className="flex-row"><View style={{ width: 6, backgroundColor: schedule.courseColor || '#2563EB' }} /><View className="flex-1 p-3">
      <Text className="font-bold text-ink-900">{schedule.startsAt}–{schedule.endsAt} · {schedule.courseName}</Text>
      {!compact ? <Text className="mt-1 text-sm text-ink-600">{schedule.courseCode || 'Tanpa kode'}{schedule.classroom ? ` · ${schedule.classroom}` : ''}</Text> : null}
      {compact && schedule.classroom ? <Text className="mt-1 text-xs text-ink-600">{schedule.classroom}</Text> : null}
    </View></View>
  </Pressable>;
}

export default function ScheduleListScreen() {
  const [schedules, setSchedules] = useState([]);
  const [selectedDay, setSelectedDay] = useState(new Date().getDay() === 0 ? 7 : new Date().getDay());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => { setLoading(true); setError(''); try { setSchedules((await api.get('/schedules')).data.data.schedules); } catch (e) { setError(getApiError(e)); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const byDay = useMemo(() => DAY_NAMES.map((_, index) => schedules.filter((s) => s.dayOfWeek === index + 1)), [schedules]);
  async function remove(schedule) { try { await api.delete(`/schedules/${schedule.scheduleId}`); await load(); } catch (e) { setError(getApiError(e)); } }
  function confirmDelete(schedule) {
    const message = `Hapus jadwal ${schedule.courseName} hari ${DAY_NAMES[schedule.dayOfWeek - 1]}?`;
    if (Platform.OS === 'web') { if (globalThis.confirm(message)) remove(schedule); return; }
    Alert.alert('Hapus jadwal?', message, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: () => remove(schedule) }]);
  }
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-5xl px-4 py-6">
    <Pressable accessibilityRole="link" className="mb-4 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    <View className="mb-5 flex-row items-center justify-between"><View className="mr-3 flex-1"><Text className="text-3xl font-bold text-ink-900">Jadwal kuliah</Text><Text className="mt-1 text-sm text-ink-600">Agenda harian dan jadwal mingguanmu.</Text></View><AppButton label="Tambah" onPress={() => router.push('/schedules/new')} /></View>
    {error ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</Text> : null}
    <View className="mb-7 rounded-card bg-white p-4 shadow-sm"><Text className="mb-3 text-xl font-bold text-ink-900">Agenda harian</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-4"><View className="flex-row gap-2">{DAY_NAMES.map((day, index) => <Pressable key={day} accessibilityRole="tab" accessibilityState={{ selected: selectedDay === index + 1 }} onPress={() => setSelectedDay(index + 1)} className={`min-h-11 items-center justify-center rounded-full px-4 py-3 ${selectedDay === index + 1 ? 'bg-brand-600' : 'bg-slate-100'}`}><Text className={`font-semibold ${selectedDay === index + 1 ? 'text-white' : 'text-ink-900'}`}>{day}</Text></Pressable>)}</View></ScrollView>
      {loading ? <Text className="py-3 text-ink-600">Memuat jadwal...</Text> : byDay[selectedDay - 1].length ? byDay[selectedDay - 1].map((s) => <View key={s.scheduleId}><ScheduleCard schedule={s} onPress={() => router.push(`/schedules/${s.scheduleId}`)} /><View className="mb-4 flex-row gap-2"><AppButton label="Ubah" variant="secondary" onPress={() => router.push(`/schedules/${s.scheduleId}`)} /><AppButton label="Hapus" variant="danger" onPress={() => confirmDelete(s)} /></View></View>) : <Text className="py-3 text-center text-sm text-ink-600">Tidak ada jadwal pada hari {DAY_NAMES[selectedDay - 1]}.</Text>}
    </View>
    <Text className="mb-3 text-xl font-bold text-ink-900">Jadwal mingguan</Text>
    <View className="flex-row flex-wrap justify-between">{DAY_NAMES.map((day, index) => <View key={day} className="mb-4 w-full rounded-card bg-white p-4 shadow-sm md:w-[48.5%]"><Text className="mb-3 text-lg font-bold text-ink-900">{day}</Text>{byDay[index].length ? byDay[index].map((s) => <ScheduleCard key={s.scheduleId} schedule={s} compact onPress={() => router.push(`/schedules/${s.scheduleId}`)} />) : <Text className="text-sm text-ink-500">Belum ada jadwal</Text>}</View>)}</View>
  </ScrollView>;
}
