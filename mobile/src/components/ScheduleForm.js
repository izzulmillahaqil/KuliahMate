import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton } from './AppButton';
import { colors } from '../design-system/tokens';

export const DAY_NAMES = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

function Field({ label, value, onChangeText, placeholder }) {
  return <View className="mb-4"><Text className="mb-2 text-sm font-semibold text-ink-900">{label}</Text><TextInput accessibilityLabel={label} autoCapitalize="none" autoCorrect={false} className="min-h-12 rounded-xl border border-slate-200 bg-white px-4 text-base text-ink-900" onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} value={value} /></View>;
}

export function ScheduleForm({ title, courses, initialValues, error, submitting, onSave }) {
  const [courseId, setCourseId] = useState(String(initialValues?.courseId ?? courses[0]?.courseId ?? ''));
  const [dayOfWeek, setDayOfWeek] = useState(Number(initialValues?.dayOfWeek ?? 1));
  const [startsAt, setStartsAt] = useState(initialValues?.startsAt ?? '08:00');
  const [endsAt, setEndsAt] = useState(initialValues?.endsAt ?? '09:30');
  const [classroom, setClassroom] = useState(initialValues?.classroom ?? '');
  const [fieldError, setFieldError] = useState('');
  function submit() {
    if (!courseId) { setFieldError('Pilih mata kuliah.'); return; }
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(startsAt) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(endsAt)) { setFieldError('Waktu harus menggunakan format HH:MM.'); return; }
    if (endsAt <= startsAt) { setFieldError('Waktu selesai harus setelah waktu mulai.'); return; }
    setFieldError('');
    onSave({ courseId, dayOfWeek, startsAt, endsAt, classroom: classroom.trim() || null });
  }
  return <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView contentContainerClassName="mx-auto w-full max-w-2xl px-5 py-8">
    <Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    <View className="rounded-card bg-white p-6 shadow-sm"><Text className="mb-6 text-2xl font-bold text-ink-900">{title}</Text>
      <Text className="mb-2 text-sm font-semibold text-ink-900">Mata kuliah</Text>
      {courses.length ? courses.map((course) => <Pressable key={course.courseId} accessibilityRole="radio" accessibilityState={{ checked: courseId === String(course.courseId) }} className={`mb-2 flex-row items-center rounded-xl border px-4 py-3 ${courseId === String(course.courseId) ? 'border-brand-500 bg-blue-50' : 'border-slate-200 bg-white'}`} onPress={() => setCourseId(String(course.courseId))}><View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: course.color || '#2563EB', marginRight: 10 }} /><Text className="flex-1 font-semibold text-ink-900">{course.name}</Text></Pressable>) : <Text className="mb-4 text-sm text-ink-600">Tambahkan mata kuliah terlebih dahulu.</Text>}
      <Text className="mb-2 mt-4 text-sm font-semibold text-ink-900">Hari</Text>
      <View className="mb-4 flex-row flex-wrap gap-2">{DAY_NAMES.map((day, index) => <Pressable key={day} accessibilityRole="radio" accessibilityState={{ checked: dayOfWeek === index + 1 }} className={`min-h-11 items-center justify-center rounded-full px-4 py-3 ${dayOfWeek === index + 1 ? 'bg-brand-600' : 'bg-slate-100'}`} onPress={() => setDayOfWeek(index + 1)}><Text className={`text-sm font-semibold ${dayOfWeek === index + 1 ? 'text-white' : 'text-ink-900'}`}>{day}</Text></Pressable>)}</View>
      <Field label="Waktu mulai (HH:MM)" value={startsAt} onChangeText={setStartsAt} placeholder="08:00" />
      <Field label="Waktu selesai (HH:MM)" value={endsAt} onChangeText={setEndsAt} placeholder="09:30" />
      <Field label="Ruang kelas (opsional)" value={classroom} onChangeText={setClassroom} placeholder="Contoh: Gedung A, Ruang 204" />
      {fieldError || error ? <Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{fieldError || error}</Text> : null}
      <View className="flex-row gap-3"><View className="flex-1"><AppButton label={submitting ? 'Menyimpan...' : 'Simpan jadwal'} disabled={submitting || !courses.length} onPress={submit} /></View><View className="flex-1"><AppButton label="Batal" variant="secondary" disabled={submitting} onPress={() => router.back()} /></View></View>
    </View>
  </ScrollView></KeyboardAvoidingView>;
}
