import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { CourseForm } from '../../../src/components/CourseForm';
import { AppButton } from '../../../src/components/AppButton';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

export default function NewCourseScreen() {
  const [semesters, setSemesters] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api.get('/semesters').then((r) => setSemesters(r.data.data.semesters)).catch((e) => setError(getApiError(e))).finally(() => setLoading(false)); }, []);
  async function save(values) {
    setSubmitting(true); setError('');
    try { const r = await api.post('/courses', values); router.replace(`/courses/${r.data.data.course.courseId}`); }
    catch (e) { setError(getApiError(e)); }
    finally { setSubmitting(false); }
  }
  if (loading) return <View className="flex-1 items-center justify-center bg-surface"><Text className="text-ink-600">Memuat semester...</Text></View>;
  if (!semesters.length && !error) return <View className="flex-1 items-center justify-center bg-surface px-6"><Text className="mb-4 text-center text-ink-900">Tambahkan semester sebelum membuat mata kuliah.</Text><AppButton label="Kelola semester" onPress={() => router.push('/semesters/new')} /></View>;
  return <CourseForm title="Tambah mata kuliah" semesters={semesters} error={error} submitting={submitting} onSave={save} />;
}
