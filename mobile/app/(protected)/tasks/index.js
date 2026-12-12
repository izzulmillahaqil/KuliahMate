import { useCallback, useMemo, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppButton } from '../../../src/components/AppButton';
import { TASK_TYPES, TASK_PRIORITIES } from '../../../src/components/TaskForm';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

const STATUSES = [{ value: 'belum', label: 'Belum dikerjakan' }, { value: 'dikerjakan', label: 'Sedang dikerjakan' }, { value: 'selesai', label: 'Selesai' }];
const STATUS_LABEL = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]));
const PRIORITY_LABEL = Object.fromEntries(TASK_PRIORITIES.map((p) => [p.value, p.label]));
const TYPE_LABEL = Object.fromEntries(TASK_TYPES.map((t) => [t.value, t.label]));

function deadlineState(task) {
  if (!task.dueAt || task.status === 'selesai') return '';
  const diff = new Date(task.dueAt).getTime() - Date.now();
  if (diff < 0) return 'terlambat';
  if (diff <= 48 * 60 * 60 * 1000) return 'mendesak';
  return '';
}
function formatDeadline(value) {
  if (!value) return 'Tanpa tenggat';
  const date = new Date(value);
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function FilterChips({ title, items, value, onSelect }) {
  return <View className="mb-3"><Text className="mb-2 text-xs font-semibold uppercase text-ink-600">{title}</Text><ScrollView horizontal showsHorizontalScrollIndicator={false}><View className="flex-row gap-2">{items.map((item) => <Pressable key={item.value || 'semua'} accessibilityRole="radio" accessibilityState={{ checked: value === item.value }} onPress={() => onSelect(item.value)} className={`min-h-11 items-center justify-center rounded-full px-3 py-3 ${value === item.value ? 'bg-brand-600' : 'bg-slate-100'}`}><Text className={`text-xs font-semibold ${value === item.value ? 'text-white' : 'text-ink-900'}`}>{item.label}</Text></Pressable>)}</View></ScrollView></View>;
}

function TaskCard({ task, onPress }) {
  const urgency = deadlineState(task);
  const urgencyLabel = urgency === 'terlambat' ? 'Terlambat' : urgency === 'mendesak' ? 'Mendesak · ≤ 48 jam' : '';
  return <Pressable accessibilityRole="link" onPress={onPress} className="mb-3 overflow-hidden rounded-card bg-white shadow-sm">
    <View className="flex-row"><View style={{ width: 7, backgroundColor: task.courseColor || '#2563EB' }} /><View className="flex-1 p-4">
      <View className="mb-2 flex-row items-start justify-between"><Text className="mr-2 flex-1 text-base font-bold text-ink-900">{task.title}</Text>{urgencyLabel ? <Text className={`rounded-full px-2 py-1 text-[10px] font-bold ${urgency === 'terlambat' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-900'}`}>{urgencyLabel}</Text> : null}</View>
      <Text className="mb-2 text-xs text-ink-600">{TYPE_LABEL[task.taskType]} · Prioritas {PRIORITY_LABEL[task.priority]} · {STATUS_LABEL[task.status]}</Text>
      <Text className={`text-sm ${urgency === 'terlambat' ? 'font-semibold text-red-700' : urgency === 'mendesak' ? 'font-semibold text-amber-800' : 'text-ink-600'}`}>Tenggat: {formatDeadline(task.dueAt)}</Text>
      {task.courseName ? <Text className="mt-2 text-xs font-semibold text-brand-700">{task.courseName}</Text> : null}
    </View></View>
  </Pressable>;
}

export default function TaskListScreen() {
  const [tasks, setTasks] = useState([]); const [courses, setCourses] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [status, setStatus] = useState(''); const [taskType, setTaskType] = useState(''); const [priority, setPriority] = useState(''); const [courseId, setCourseId] = useState(''); const [ascending, setAscending] = useState(true);
  const load = useCallback(async () => { setLoading(true); setError(''); try { const [t, c] = await Promise.all([api.get('/tasks'), api.get('/courses')]); setTasks(t.data.data.tasks); setCourses(c.data.data.courses); } catch (e) { setError(getApiError(e)); } finally { setLoading(false); } }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  const filtered = useMemo(() => tasks.filter((t) => (!status || t.status === status) && (!taskType || t.taskType === taskType) && (!priority || t.priority === priority) && (!courseId || t.courseId === courseId)).sort((a, b) => {
    if (!a.dueAt && !b.dueAt) return a.title.localeCompare(b.title, 'id');
    if (!a.dueAt) return 1; if (!b.dueAt) return -1;
    return (new Date(a.dueAt) - new Date(b.dueAt)) * (ascending ? 1 : -1);
  }), [tasks, status, taskType, priority, courseId, ascending]);
  async function remove(task) { try { await api.delete(`/tasks/${task.taskId}`); await load(); } catch (e) { setError(getApiError(e)); } }
  function confirmDelete(task) { const message = `Hapus ${task.title}?`; if (Platform.OS === 'web') { if (globalThis.confirm(message)) remove(task); return; } Alert.alert('Hapus tugas?', message, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: () => remove(task) }]); }
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-4xl px-4 py-6">
    <Pressable accessibilityRole="link" className="mb-4 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    <View className="mb-5 flex-row items-center justify-between"><View className="mr-3 flex-1"><Text className="text-3xl font-bold text-ink-900">Tugas & ujian</Text><Text className="mt-1 text-sm text-ink-600">Pantau tenggat dan progres akademikmu.</Text></View><AppButton label="Tambah" onPress={() => router.push('/tasks/new')} /></View>
    {error ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</Text> : null}
    <View className="mb-5 rounded-card bg-white p-4 shadow-sm">
      <Text className="mb-3 text-lg font-bold text-ink-900">Filter dan urutan</Text>
      <FilterChips title="Status" items={[{ value: '', label: 'Semua' }, ...STATUSES]} value={status} onSelect={setStatus} />
      <FilterChips title="Jenis" items={[{ value: '', label: 'Semua' }, ...TASK_TYPES]} value={taskType} onSelect={setTaskType} />
      <FilterChips title="Prioritas" items={[{ value: '', label: 'Semua' }, ...TASK_PRIORITIES]} value={priority} onSelect={setPriority} />
      <FilterChips title="Mata kuliah" items={[{ value: '', label: 'Semua' }, ...courses.map((c) => ({ value: String(c.courseId), label: c.name }))]} value={courseId} onSelect={setCourseId} />
      <Pressable accessibilityRole="button" className="self-start rounded-full bg-blue-50 px-3 py-2" onPress={() => setAscending(!ascending)}><Text className="text-xs font-semibold text-brand-700">Tenggat {ascending ? 'terdekat dahulu' : 'terjauh dahulu'} · Ubah urutan</Text></Pressable>
    </View>
    {loading ? <Text className="py-8 text-center text-ink-600">Memuat tugas...</Text> : null}
    {!loading && !filtered.length ? <View className="rounded-card bg-white p-6"><Text className="mb-4 text-center text-ink-600">Tidak ada tugas yang sesuai filter.</Text><AppButton label="Tambah tugas atau ujian" onPress={() => router.push('/tasks/new')} /></View> : null}
    {!loading ? filtered.map((task) => <View key={task.taskId}><TaskCard task={task} onPress={() => router.push(`/tasks/${task.taskId}`)} /><View className="mb-4 flex-row gap-2"><AppButton label="Detail" variant="secondary" onPress={() => router.push(`/tasks/${task.taskId}`)} /><AppButton label="Hapus" variant="danger" onPress={() => confirmDelete(task)} /></View></View>) : null}
  </ScrollView>;
}
