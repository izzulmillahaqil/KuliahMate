import { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppButton } from '../../../src/components/AppButton';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

export default function CourseListScreen() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const loadCourses = useCallback(async () => {
    setLoading(true); setError('');
    try { setCourses((await api.get('/courses')).data.data.courses); }
    catch (e) { setError(getApiError(e)); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { loadCourses(); }, [loadCourses]));

  async function deleteCourse(course) {
    try { await api.delete(`/courses/${course.courseId}`); await loadCourses(); }
    catch (e) { setError(getApiError(e)); }
  }
  function confirmDelete(course) {
    const message = `Hapus ${course.name}? Jadwal, tugas, catatan, dan sesi belajar yang terkait juga akan dihapus.`;
    if (Platform.OS === 'web') { if (globalThis.confirm(message)) deleteCourse(course); return; }
    Alert.alert('Hapus mata kuliah?', message, [
      { text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: () => deleteCourse(course) },
    ]);
  }

  return (
    <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-2xl px-5 py-8">
      <Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
      <View className="mb-6 flex-row items-center justify-between">
        <View className="mr-3 flex-1"><Text className="text-3xl font-bold text-ink-900">Mata kuliah</Text><Text className="mt-1 text-sm text-ink-600">Kelola mata kuliah di setiap semester.</Text></View>
        <AppButton label="Tambah" onPress={() => router.push('/courses/new')} />
      </View>
      {error ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</Text> : null}
      {loading ? <Text className="py-8 text-center text-ink-600">Memuat mata kuliah...</Text> : null}
      {!loading && !courses.length ? <View className="rounded-card bg-white p-6"><Text className="mb-4 text-center text-ink-600">Belum ada mata kuliah. Tambahkan mata kuliah pertamamu.</Text><AppButton label="Tambah mata kuliah" onPress={() => router.push('/courses/new')} /></View> : null}
      {!loading ? courses.map((course) => (
        <View key={course.courseId} className="mb-4 overflow-hidden rounded-card bg-white shadow-sm">
          <Pressable accessibilityRole="link" className="flex-row" onPress={() => router.push(`/courses/${course.courseId}`)}>
            <View style={{ width: 8, backgroundColor: course.color || '#2563EB' }} />
            <View className="flex-1 p-5">
              <View className="mb-2 flex-row items-start justify-between"><Text className="mr-2 flex-1 text-lg font-bold text-ink-900">{course.name}</Text><Text className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-brand-700">{course.credits} SKS</Text></View>
              <Text className="text-sm text-ink-600">{course.courseCode || 'Tanpa kode'}{course.lecturerName ? ` · ${course.lecturerName}` : ''}</Text>
              <Text className="mt-2 text-xs font-semibold text-brand-700">{course.semesterName}</Text>
            </View>
          </Pressable>
          <View className="flex-row gap-2 px-5 pb-4"><AppButton label="Detail" variant="secondary" onPress={() => router.push(`/courses/${course.courseId}`)} /><AppButton label="Hapus" variant="danger" onPress={() => confirmDelete(course)} /></View>
        </View>
      )) : null}
    </ScrollView>
  );
}
