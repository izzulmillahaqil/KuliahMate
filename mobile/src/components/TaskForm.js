import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton } from './AppButton';
import { colors } from '../design-system/tokens';

export const TASK_TYPES = [
  { value: 'tugas', label: 'Tugas' }, { value: 'ujian', label: 'Ujian' },
  { value: 'proyek', label: 'Proyek' }, { value: 'kuis', label: 'Kuis' }, { value: 'lainnya', label: 'Lainnya' },
];
export const TASK_PRIORITIES = [
  { value: 'rendah', label: 'Rendah' }, { value: 'sedang', label: 'Sedang' }, { value: 'tinggi', label: 'Tinggi' },
];

function localDeadline(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function Field({ label, value, onChangeText, placeholder, multiline = false }) {
  return <View className="mb-4"><Text className="mb-2 text-sm font-semibold text-ink-900">{label}</Text><TextInput accessibilityLabel={label} autoCapitalize={multiline ? 'sentences' : 'none'} autoCorrect={false} className={`rounded-xl border border-slate-200 bg-white px-4 text-base text-ink-900 ${multiline ? 'min-h-28 py-3' : 'min-h-12'}`} multiline={multiline} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} value={value} /></View>;
}

function ChoiceRow({ label, options, selected, onSelect }) {
  return <View className="mb-5"><Text className="mb-2 text-sm font-semibold text-ink-900">{label}</Text><View className="flex-row flex-wrap gap-2">{options.map((option) => <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: selected === option.value }} onPress={() => onSelect(option.value)} className={`min-h-11 items-center justify-center rounded-full px-3 py-3 ${selected === option.value ? 'bg-brand-600' : 'bg-slate-100'}`}><Text className={`text-sm font-semibold ${selected === option.value ? 'text-white' : 'text-ink-900'}`}>{option.label}</Text></Pressable>)}</View></View>;
}

function parseLocalDeadline(value) {
  if (!value) return { valid: true, iso: null };
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) return { valid: false };
  const [, y, mo, d, h, mi] = match.map(Number);
  const date = new Date(y, mo - 1, d, h, mi);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d || date.getHours() !== h || date.getMinutes() !== mi) return { valid: false };
  return { valid: true, iso: date.toISOString() };
}

export function TaskForm({ title, initialValues, courses, error, submitting, onSave }) {
  const [taskTitle, setTaskTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [taskType, setTaskType] = useState(initialValues?.taskType ?? 'tugas');
  const [priority, setPriority] = useState(initialValues?.priority ?? 'sedang');
  const [courseId, setCourseId] = useState(initialValues?.courseId ? String(initialValues.courseId) : '');
  const [dueAt, setDueAt] = useState(localDeadline(initialValues?.dueAt));
  const [fieldError, setFieldError] = useState('');
  function submit() {
    if (!taskTitle.trim()) { setFieldError('Judul wajib diisi.'); return; }
    if (taskTitle.trim().length > 180) { setFieldError('Judul maksimal 180 karakter.'); return; }
    const deadline = parseLocalDeadline(dueAt);
    if (!deadline.valid) { setFieldError('Masukkan tenggat yang valid dengan format YYYY-MM-DDTHH:MM.'); return; }
    setFieldError('');
    onSave({ title: taskTitle.trim(), description: description.trim() || null, taskType, priority, courseId: courseId || null, dueAt: deadline.iso });
  }
  const courseOptions = [{ value: '', label: 'Tanpa mata kuliah' }, ...courses.map((c) => ({ value: String(c.courseId), label: c.name }))];
  return <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerClassName="mx-auto w-full max-w-2xl px-5 py-8">
    <Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    <View className="rounded-card bg-white p-6 shadow-sm"><Text className="mb-6 text-2xl font-bold text-ink-900">{title}</Text>
      <Field label="Judul" value={taskTitle} onChangeText={setTaskTitle} placeholder="Contoh: Makalah Etika Profesi" />
      <Field label="Deskripsi (opsional)" value={description} onChangeText={setDescription} placeholder="Catatan atau instruksi tugas" multiline />
      <ChoiceRow label="Jenis" options={TASK_TYPES} selected={taskType} onSelect={setTaskType} />
      <ChoiceRow label="Prioritas" options={TASK_PRIORITIES} selected={priority} onSelect={setPriority} />
      <ChoiceRow label="Mata kuliah (opsional)" options={courseOptions} selected={courseId} onSelect={setCourseId} />
      <Field label="Tenggat (opsional)" value={dueAt} onChangeText={setDueAt} placeholder="YYYY-MM-DDTHH:MM" />
      <Text className="mb-4 -mt-2 text-xs text-ink-600">Contoh: 2026-12-20T23:59. Waktu mengikuti zona perangkatmu. Tenggat lampau dapat disimpan dan akan ditandai terlambat.</Text>
      {fieldError || error ? <Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{fieldError || error}</Text> : null}
      <View className="flex-row gap-3"><View className="flex-1"><AppButton label={submitting ? 'Menyimpan...' : 'Simpan'} disabled={submitting} onPress={submit} /></View><View className="flex-1"><AppButton label="Batal" variant="secondary" disabled={submitting} onPress={() => router.back()} /></View></View>
    </View>
  </ScrollView></KeyboardAvoidingView>;
}
