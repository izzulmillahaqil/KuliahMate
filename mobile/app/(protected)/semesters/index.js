import { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppButton } from '../../../src/components/AppButton';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

function formatDate(value) {
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'long' }).format(new Date(year, month - 1, day));
}

export default function SemesterListScreen() {
  const [semesters, setSemesters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSemesters = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/semesters');
      setSemesters(response.data.data.semesters);
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadSemesters(); }, [loadSemesters]));

  async function activateSemester(semesterId) {
    setError('');
    try {
      await api.patch(`/semesters/${semesterId}/activate`);
      await loadSemesters();
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }

  async function deleteSemester(semester) {
    setError('');
    try {
      await api.delete(`/semesters/${semester.semesterId}`);
      await loadSemesters();
    } catch (requestError) {
      setError(getApiError(requestError));
    }
  }

  function confirmDelete(semester) {
    const message = `Hapus ${semester.name}? Semester yang memiliki mata kuliah tidak dapat dihapus.`;
    if (Platform.OS === 'web') {
      if (globalThis.confirm(message)) deleteSemester(semester);
      return;
    }
    Alert.alert('Hapus semester?', message, [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: () => deleteSemester(semester) },
    ]);
  }

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-2xl px-5 py-8">
      <Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}>
        <Text className="font-semibold text-brand-600">‹ Kembali</Text>
      </Pressable>
      <View className="mb-6 flex-row items-center justify-between">
        <View className="mr-3 flex-1">
          <Text className="text-3xl font-bold text-ink-900">Semester</Text>
          <Text className="mt-1 text-sm text-ink-600">Atur periode kuliahmu.</Text>
        </View>
        <AppButton label="Tambah" onPress={() => router.push('/semesters/new')} />
      </View>

      {error ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</Text> : null}
      {loading ? <Text className="py-8 text-center text-ink-600">Memuat semester...</Text> : null}
      {!loading && semesters.length === 0 ? (
        <View className="rounded-card bg-white p-6">
          <Text className="mb-4 text-center text-ink-600">Belum ada semester. Tambahkan semester pertamamu.</Text>
          <AppButton label="Tambah semester" onPress={() => router.push('/semesters/new')} />
        </View>
      ) : null}

      {!loading ? semesters.map((semester) => (
        <View key={semester.semesterId} className="mb-4 rounded-card bg-white p-5 shadow-sm">
          <View className="mb-2 flex-row items-start justify-between">
            <Text className="mr-3 flex-1 text-lg font-bold text-ink-900">{semester.name}</Text>
            {semester.isActive ? (
              <View className="rounded-full bg-green-100 px-3 py-1">
                <Text className="text-xs font-semibold text-green-800">Aktif</Text>
              </View>
            ) : null}
          </View>
          <Text className="mb-4 text-sm text-ink-600">
            {formatDate(semester.startDate)} – {formatDate(semester.endDate)}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {!semester.isActive ? (
              <AppButton label="Aktifkan" variant="secondary" onPress={() => activateSemester(semester.semesterId)} />
            ) : null}
            <AppButton label="Ubah" variant="secondary" onPress={() => router.push(`/semesters/${semester.semesterId}`)} />
            <AppButton label="Hapus" variant="danger" onPress={() => confirmDelete(semester)} />
          </View>
        </View>
      )) : null}
    </ScrollView>
  );
}
