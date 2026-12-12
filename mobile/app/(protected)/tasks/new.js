import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { TaskForm } from '../../../src/components/TaskForm';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

export default function NewTaskScreen() {
  const [courses, setCourses] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [submitting, setSubmitting] = useState(false);
  useEffect(() => { api.get('/courses').then((r) => setCourses(r.data.data.courses)).catch((e) => setError(getApiError(e))).finally(() => setLoading(false)); }, []);
  async function save(values) { setSubmitting(true); setError(''); try { const r = await api.post('/tasks', values); router.replace(`/tasks/${r.data.data.task.taskId}`); } catch (e) { setError(getApiError(e)); } finally { setSubmitting(false); } }
  if (loading) return <View className="flex-1 items-center justify-center bg-surface"><Text className="text-ink-600">Memuat mata kuliah...</Text></View>;
  return <TaskForm title="Tambah tugas atau ujian" courses={courses} error={error} submitting={submitting} onSave={save} />;
}
