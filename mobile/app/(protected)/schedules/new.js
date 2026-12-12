import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { AppButton } from '../../../src/components/AppButton';
import { ScheduleForm } from '../../../src/components/ScheduleForm';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

export default function NewScheduleScreen() {
  const [courses, setCourses] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [submitting, setSubmitting] = useState(false);
  useEffect(() => { api.get('/courses').then((r) => setCourses(r.data.data.courses)).catch((e) => setError(getApiError(e))).finally(() => setLoading(false)); }, []);
  async function save(values) { setSubmitting(true); setError(''); try { const r = await api.post('/schedules', values); router.replace(`/schedules/${r.data.data.schedule.scheduleId}`); } catch (e) { setError(getApiError(e)); } finally { setSubmitting(false); } }
  if (loading) return <View className="flex-1 items-center justify-center bg-surface"><Text className="text-ink-600">Memuat mata kuliah...</Text></View>;
  if (!courses.length && !error) return <View className="flex-1 items-center justify-center bg-surface px-6"><Text className="mb-4 text-center text-ink-900">Tambahkan mata kuliah sebelum membuat jadwal.</Text><AppButton label="Kelola mata kuliah" onPress={() => router.push('/courses')} /></View>;
  return <ScheduleForm title="Tambah jadwal" courses={courses} error={error} submitting={submitting} onSave={save} />;
}
