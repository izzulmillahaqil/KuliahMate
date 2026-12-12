import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { router } from 'expo-router';
import { AppButton } from './AppButton';
import { colors } from '../design-system/tokens';

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function FormField({ label, value, onChangeText, placeholder, error, autoCapitalize = 'none' }) {
  return (
    <View className="mb-5">
      <Text className="mb-2 text-sm font-semibold text-ink-900">{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        className={`min-h-12 rounded-xl border bg-white px-4 text-base text-ink-900 ${error ? 'border-red-500' : 'border-slate-200'}`}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        value={value}
      />
      {error ? <Text accessibilityRole="alert" className="mt-1 text-sm text-red-700">{error}</Text> : null}
    </View>
  );
}

export function SemesterForm({ title, initialValues, error, submitting, onSave }) {
  const [name, setName] = useState(initialValues?.name ?? '');
  const [startDate, setStartDate] = useState(initialValues?.startDate ?? '');
  const [endDate, setEndDate] = useState(initialValues?.endDate ?? '');
  const [isActive, setIsActive] = useState(initialValues?.isActive ?? false);
  const [fieldErrors, setFieldErrors] = useState({});

  function submit() {
    const nextErrors = {
      name: name.trim() ? '' : 'Nama semester wajib diisi.',
      startDate: validDate(startDate) ? '' : 'Masukkan tanggal mulai dengan format YYYY-MM-DD.',
      endDate: validDate(endDate) ? '' : 'Masukkan tanggal selesai dengan format YYYY-MM-DD.',
    };
    if (!nextErrors.startDate && !nextErrors.endDate && endDate < startDate) {
      nextErrors.endDate = 'Tanggal selesai tidak boleh sebelum tanggal mulai.';
    }
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;
    onSave({ name: name.trim(), startDate, endDate, isActive });
  }

  return (
    <KeyboardAvoidingView className="flex-1 bg-surface" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerClassName="mx-auto w-full max-w-2xl px-5 py-8">
        <Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}>
          <Text className="font-semibold text-brand-600">‹ Kembali</Text>
        </Pressable>
        <View className="rounded-card bg-white p-6 shadow-sm">
          <Text className="mb-6 text-2xl font-bold text-ink-900">{title}</Text>
          <FormField
            label="Nama semester"
            value={name}
            onChangeText={setName}
            placeholder="Contoh: Semester Ganjil 2026/2027"
            error={fieldErrors.name}
            autoCapitalize="sentences"
          />
          <FormField
            label="Tanggal mulai"
            value={startDate}
            onChangeText={setStartDate}
            placeholder="YYYY-MM-DD"
            error={fieldErrors.startDate}
          />
          <FormField
            label="Tanggal selesai"
            value={endDate}
            onChangeText={setEndDate}
            placeholder="YYYY-MM-DD"
            error={fieldErrors.endDate}
          />
          <View className="mb-6 flex-row items-center justify-between rounded-xl bg-surface px-4 py-3">
            <View className="mr-4 flex-1">
              <Text className="text-sm font-semibold text-ink-900">Semester aktif</Text>
              <Text className="mt-1 text-xs text-ink-600">Semester aktif sebelumnya akan dinonaktifkan.</Text>
            </View>
            <Switch
              accessibilityLabel="Jadikan semester aktif"
              onValueChange={setIsActive}
              trackColor={{ false: '#cbd5e1', true: '#93c5fd' }}
              thumbColor={isActive ? '#2563eb' : '#f8fafc'}
              value={isActive}
            />
          </View>
          {error ? <Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{error}</Text> : null}
          <View className="flex-row gap-3">
            <View className="flex-1"><AppButton label={submitting ? 'Menyimpan...' : 'Simpan'} disabled={submitting} onPress={submit} /></View>
            <View className="flex-1"><AppButton label="Batal" variant="secondary" disabled={submitting} onPress={() => router.back()} /></View>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
