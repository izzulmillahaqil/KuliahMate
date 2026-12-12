import { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { AppButton } from '../../../src/components/AppButton';
import { ScheduleForm, DAY_NAMES } from '../../../src/components/ScheduleForm';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

export default function ScheduleDetailScreen() {
  const { id } = useLocalSearchParams(); const scheduleId = Array.isArray(id) ? id[0] : id;
  const [schedule, setSchedule] = useState(null); const [courses, setCourses] = useState([]); const [error, setError] = useState(''); const [editing, setEditing] = useState(false); const [submitting, setSubmitting] = useState(false);
  const load = useCallback(async () => { setError(''); try { const [s, c] = await Promise.all([api.get(`/schedules/${scheduleId}`), api.get('/courses')]); setSchedule(s.data.data.schedule); setCourses(c.data.data.courses); } catch (e) { setError(getApiError(e)); } }, [scheduleId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  async function save(values) { setSubmitting(true); setError(''); try { const r = await api.put(`/schedules/${scheduleId}`, values); setSchedule(r.data.data.schedule); setEditing(false); } catch (e) { setError(getApiError(e)); } finally { setSubmitting(false); } }
  async function remove() { try { await api.delete(`/schedules/${scheduleId}`); router.replace('/schedules'); } catch (e) { setError(getApiError(e)); } }
  function confirmDelete() { const message = `Hapus jadwal ${schedule.courseName}?`; if (Platform.OS === 'web') { if (globalThis.confirm(message)) remove(); return; } Alert.alert('Hapus jadwal?', message, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: remove }]); }
  if (editing && schedule) return <ScheduleForm title="Ubah jadwal" courses={courses} initialValues={schedule} error={error} submitting={submitting} onSave={save} />;
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-2xl px-5 py-8"><Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    {error ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</Text> : null}
    {!schedule ? <Text className="py-8 text-center text-ink-600">Memuat jadwal...</Text> : <View className="overflow-hidden rounded-card bg-white shadow-sm"><View style={{ height: 10, backgroundColor: schedule.courseColor || '#2563EB' }} /><View className="p-6"><Text className="text-xs font-semibold uppercase text-ink-600">Mata kuliah</Text><Text className="mb-5 mt-1 text-2xl font-bold text-ink-900">{schedule.courseName}</Text><Text className="text-xs font-semibold uppercase text-ink-600">Hari</Text><Text className="mb-5 mt-1 text-base text-ink-900">{DAY_NAMES[schedule.dayOfWeek - 1]}</Text><Text className="text-xs font-semibold uppercase text-ink-600">Waktu</Text><Text className="mb-5 mt-1 text-base text-ink-900">{schedule.startsAt}–{schedule.endsAt}</Text><Text className="text-xs font-semibold uppercase text-ink-600">Ruang kelas</Text><Text className="mb-6 mt-1 text-base text-ink-900">{schedule.classroom || 'Belum diisi'}</Text><View className="flex-row gap-2"><AppButton label="Ubah" onPress={() => setEditing(true)} /><AppButton label="Hapus" variant="danger" onPress={confirmDelete} /></View></View></View>}
  </ScrollView>;
}
