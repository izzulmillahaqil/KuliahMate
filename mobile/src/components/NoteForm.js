import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton } from './AppButton';
import { colors } from '../design-system/tokens';

function Field({ label, value, onChangeText, placeholder, multiline = false }) {
  return <View className="mb-5"><Text className="mb-2 text-sm font-semibold text-ink-900">{label}</Text><TextInput accessibilityLabel={label} autoCapitalize="sentences" autoCorrect={false} className={`rounded-xl border border-slate-200 bg-white px-4 text-base leading-6 text-ink-900 ${multiline ? 'min-h-80 py-4' : 'min-h-12'}`} multiline={multiline} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.muted} textAlignVertical={multiline ? 'top' : 'center'} value={value} /></View>;
}

export function NoteForm({ title, initialValues, courses, error, submitting, onSave }) {
  const [noteTitle, setNoteTitle] = useState(initialValues?.title ?? '');
  const [content, setContent] = useState(initialValues?.content ?? '');
  const [courseId, setCourseId] = useState(initialValues?.courseId ? String(initialValues.courseId) : '');
  const [fieldError, setFieldError] = useState('');
  function submit() {
    if (!noteTitle.trim()) { setFieldError('Judul catatan wajib diisi.'); return; }
    if (noteTitle.trim().length > 180) { setFieldError('Judul maksimal 180 karakter.'); return; }
    if (!content.trim()) { setFieldError('Isi catatan wajib diisi.'); return; }
    if (content.trim().length > 100000) { setFieldError('Isi catatan maksimal 100.000 karakter.'); return; }
    setFieldError('');
    onSave({ title: noteTitle.trim(), content: content.trim(), courseId: courseId || null });
  }
  const options = [{ id: '', label: 'Tanpa mata kuliah' }, ...courses.map((course) => ({ id: String(course.courseId), label: course.name, color: course.color }))];
  return <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerClassName="mx-auto w-full max-w-3xl px-5 py-8">
    <Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    <View className="rounded-card bg-white p-6 shadow-sm"><Text className="mb-6 text-2xl font-bold text-ink-900">{title}</Text>
      <Field label="Judul catatan" value={noteTitle} onChangeText={setNoteTitle} placeholder="Contoh: Ringkasan Sistem Operasi" />
      <Text className="mb-2 text-sm font-semibold text-ink-900">Mata kuliah (opsional)</Text>
      <View className="mb-5 flex-row flex-wrap gap-2">{options.map((option) => <Pressable key={option.id || 'tanpa-mata-kuliah'} accessibilityRole="radio" accessibilityState={{ checked: courseId === option.id }} onPress={() => setCourseId(option.id)} className={`flex-row items-center rounded-full px-3 py-2 ${courseId === option.id ? 'bg-brand-600' : 'bg-slate-100'}`}>
        {option.color ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: option.color, marginRight: 7 }} /> : null}
        <Text className={`text-sm font-semibold ${courseId === option.id ? 'text-white' : 'text-ink-900'}`}>{option.label}</Text>
      </Pressable>)}</View>
      <Field label="Isi catatan" value={content} onChangeText={setContent} placeholder="Tulis catatan kuliahmu di sini..." multiline />
      {fieldError || error ? <Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{fieldError || error}</Text> : null}
      <View className="flex-row gap-3"><View className="flex-1"><AppButton label={submitting ? 'Menyimpan...' : 'Simpan catatan'} disabled={submitting} onPress={submit} /></View><View className="flex-1"><AppButton label="Batal" variant="secondary" disabled={submitting} onPress={() => router.back()} /></View></View>
    </View>
  </ScrollView></KeyboardAvoidingView>;
}
