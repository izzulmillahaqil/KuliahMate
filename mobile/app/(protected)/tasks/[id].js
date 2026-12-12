import { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { AppButton } from '../../../src/components/AppButton';
import { TASK_TYPES, TASK_PRIORITIES, TaskForm } from '../../../src/components/TaskForm';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

const TYPES = Object.fromEntries(TASK_TYPES.map((t) => [t.value, t.label]));
const PRIORITIES = Object.fromEntries(TASK_PRIORITIES.map((p) => [p.value, p.label]));
const STATUSES = [{ value: 'belum', label: 'Belum dikerjakan' }, { value: 'dikerjakan', label: 'Sedang dikerjakan' }, { value: 'selesai', label: 'Selesai' }];
const STATUS = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]));
function deadlineState(task) { if (!task.dueAt || task.status === 'selesai') return ''; const left = new Date(task.dueAt).getTime() - Date.now(); if (left < 0) return 'terlambat'; if (left <= 48 * 3600000) return 'mendesak'; return ''; }

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams(); const taskId = Array.isArray(id) ? id[0] : id;
  const [task, setTask] = useState(null); const [courses, setCourses] = useState([]); const [error, setError] = useState(''); const [editing, setEditing] = useState(false); const [submitting, setSubmitting] = useState(false);
  const load = useCallback(async () => { setError(''); try { const [t, c] = await Promise.all([api.get(`/tasks/${taskId}`), api.get('/courses')]); setTask(t.data.data.task); setCourses(c.data.data.courses); } catch (e) { setError(getApiError(e)); } }, [taskId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  async function save(values) { setSubmitting(true); setError(''); try { const r = await api.put(`/tasks/${taskId}`, values); setTask(r.data.data.task); setEditing(false); } catch (e) { setError(getApiError(e)); } finally { setSubmitting(false); } }
  async function updateStatus(status) { setError(''); try { const r = await api.patch(`/tasks/${taskId}/status`, { status }); setTask(r.data.data.task); } catch (e) { setError(getApiError(e)); } }
  async function remove() { try { await api.delete(`/tasks/${taskId}`); router.replace('/tasks'); } catch (e) { setError(getApiError(e)); } }
  function confirmDelete() { const message = `Hapus ${task.title}?`; if (Platform.OS === 'web') { if (globalThis.confirm(message)) remove(); return; } Alert.alert('Hapus tugas?', message, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: remove }]); }
  if (editing && task) return <TaskForm title="Ubah tugas atau ujian" initialValues={task} courses={courses} error={error} submitting={submitting} onSave={save} />;
  const urgency = task ? deadlineState(task) : '';
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-2xl px-5 py-8"><Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    {error ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</Text> : null}
    {!task ? <Text className="py-8 text-center text-ink-600">Memuat tugas...</Text> : <View className="overflow-hidden rounded-card bg-white shadow-sm"><View style={{ height: 10, backgroundColor: task.courseColor || '#2563EB' }} /><View className="p-6">
      {urgency ? <Text className={`mb-3 self-start rounded-full px-3 py-1 text-xs font-bold ${urgency === 'terlambat' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'}`}>{urgency === 'terlambat' ? 'Terlambat' : 'Mendesak · tenggat dalam 48 jam'}</Text> : null}
      <Text className="text-2xl font-bold text-ink-900">{task.title}</Text><Text className="mb-5 mt-2 text-sm text-ink-600">{TYPES[task.taskType]} · Prioritas {PRIORITIES[task.priority]}</Text>
      <Text className="mb-1 text-xs font-semibold uppercase text-ink-600">Status</Text><Text className="mb-3 text-base text-ink-900">{STATUS[task.status]}</Text>
      <Text className="mb-1 text-xs font-semibold uppercase text-ink-600">Tenggat</Text><Text className={`mb-5 text-base ${urgency === 'terlambat' ? 'font-semibold text-red-700' : 'text-ink-900'}`}>{task.dueAt ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short' }).format(new Date(task.dueAt)) : 'Tanpa tenggat'}</Text>
      <Text className="mb-1 text-xs font-semibold uppercase text-ink-600">Mata kuliah</Text><Text className="mb-5 text-base text-ink-900">{task.courseName || 'Tidak terhubung'}</Text>
      <Text className="mb-1 text-xs font-semibold uppercase text-ink-600">Deskripsi</Text><Text className="mb-6 text-base text-ink-900">{task.description || 'Belum ada deskripsi.'}</Text>
      <Text className="mb-2 text-sm font-semibold text-ink-900">Perbarui status</Text><View className="mb-5 flex-row flex-wrap gap-2">{STATUSES.map((s) => <AppButton key={s.value} label={s.label} variant={task.status === s.value ? 'primary' : 'secondary'} onPress={() => updateStatus(s.value)} />)}</View>
      <View className="flex-row gap-2"><AppButton label="Ubah" onPress={() => setEditing(true)} /><AppButton label="Hapus" variant="danger" onPress={confirmDelete} /></View>
    </View></View>}
  </ScrollView>;
}
