import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton } from './AppButton';
import { colors } from '../design-system/tokens';

function Field({ label, value, onChangeText, placeholder, error, keyboardType = 'default', autoCapitalize = 'sentences' }) {
  return (
    <View className="mb-4">
      <Text className="mb-2 text-sm font-semibold text-ink-900">{label}</Text>
      <TextInput accessibilityLabel={label} autoCapitalize={autoCapitalize} autoCorrect={false}
        className={`min-h-12 rounded-xl border bg-white px-4 text-base text-ink-900 ${error ? 'border-red-500' : 'border-slate-200'}`}
        keyboardType={keyboardType} onChangeText={onChangeText} placeholder={placeholder}
        placeholderTextColor={colors.muted} value={value} />
      {error ? <Text accessibilityRole="alert" className="mt-1 text-sm text-red-700">{error}</Text> : null}
    </View>
  );
}

export function CourseForm({ title, initialValues, semesters, error, submitting, onSave }) {
  const [courseCode, setCourseCode] = useState(initialValues?.courseCode ?? '');
  const [name, setName] = useState(initialValues?.name ?? '');
  const [lecturerName, setLecturerName] = useState(initialValues?.lecturerName ?? '');
  const [credits, setCredits] = useState(String(initialValues?.credits ?? 3));
  const [color, setColor] = useState(initialValues?.color ?? '#2563EB');
  const [semesterId, setSemesterId] = useState(String(initialValues?.semesterId ?? semesters.find((s) => s.isActive)?.semesterId ?? ''));
  const [fieldErrors, setFieldErrors] = useState({});

  function submit() {
    const numberCredits = Number(credits);
    const nextErrors = {
      name: name.trim() && name.trim().length <= 160 ? '' : 'Nama mata kuliah wajib diisi (maksimal 160 karakter).',
      credits: Number.isInteger(numberCredits) && numberCredits >= 1 && numberCredits <= 30 ? '' : 'SKS harus berupa bilangan bulat 1 sampai 30.',
      color: /^#[0-9a-fA-F]{6}$/.test(color) ? '' : 'Warna harus menggunakan format #RRGGBB.',
      semesterId: semesterId ? '' : 'Pilih semester.',
    };
    if (courseCode.trim().length > 32) nextErrors.courseCode = 'Kode maksimal 32 karakter.';
    else nextErrors.courseCode = '';
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    onSave({ courseCode: courseCode.trim() || null, name: name.trim(), lecturerName: lecturerName.trim() || null,
      credits: numberCredits, color: color.toUpperCase(), semesterId });
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="mx-auto w-full max-w-2xl px-5 py-8">
        <Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}>
          <Text className="font-semibold text-brand-600">‹ Kembali</Text>
        </Pressable>
        <View className="rounded-card bg-white p-6 shadow-sm">
          <Text className="mb-6 text-2xl font-bold text-ink-900">{title}</Text>
          <Field label="Kode mata kuliah (opsional)" value={courseCode} onChangeText={setCourseCode} placeholder="Contoh: IF101" error={fieldErrors.courseCode} autoCapitalize="characters" />
          <Field label="Nama mata kuliah" value={name} onChangeText={setName} placeholder="Contoh: Pemrograman Dasar" error={fieldErrors.name} />
          <Field label="Dosen pengampu (opsional)" value={lecturerName} onChangeText={setLecturerName} placeholder="Nama dosen" />
          <Field label="Jumlah SKS" value={credits} onChangeText={setCredits} placeholder="3" keyboardType="numeric" error={fieldErrors.credits} />
          <Field label="Warna kartu (#RRGGBB)" value={color} onChangeText={setColor} placeholder="#2563EB" error={fieldErrors.color} autoCapitalize="characters" />
          <View className="mb-5">
            <Text className="mb-2 text-sm font-semibold text-ink-900">Semester</Text>
            {semesters.length ? semesters.map((semester) => (
              <Pressable key={semester.semesterId} accessibilityRole="radio" accessibilityState={{ checked: semesterId === String(semester.semesterId) }}
                className={`mb-2 rounded-xl border px-4 py-3 ${semesterId === String(semester.semesterId) ? 'border-brand-500 bg-blue-50' : 'border-slate-200 bg-white'}`}
                onPress={() => setSemesterId(String(semester.semesterId))}>
                <Text className="font-semibold text-ink-900">{semester.name}{semester.isActive ? ' · Aktif' : ''}</Text>
              </Pressable>
            )) : <Text className="text-sm text-ink-600">Tambahkan semester terlebih dahulu.</Text>}
            {fieldErrors.semesterId ? <Text accessibilityRole="alert" className="mt-1 text-sm text-red-700">{fieldErrors.semesterId}</Text> : null}
          </View>
          {error ? <Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{error}</Text> : null}
          <View className="flex-row gap-3">
            <View className="flex-1"><AppButton label={submitting ? 'Menyimpan...' : 'Simpan'} disabled={submitting || !semesters.length} onPress={submit} /></View>
            <View className="flex-1"><AppButton label="Batal" variant="secondary" disabled={submitting} onPress={() => router.back()} /></View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
