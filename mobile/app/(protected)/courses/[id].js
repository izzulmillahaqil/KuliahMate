import { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { AppButton } from '../../../src/components/AppButton';
import { CourseForm } from '../../../src/components/CourseForm';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

export default function CourseDetailsScreen() {
  const { id } = useLocalSearchParams();
  const courseId = Array.isArray(id) ? id[0] : id;
  const [course, setCourse] = useState(null);
  const [semesters, setSemesters] = useState([]);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const load = useCallback(async () => {
    setError('');
    try { const [c, s] = await Promise.all([api.get(`/courses/${courseId}`), api.get('/semesters')]); setCourse(c.data.data.course); setSemesters(s.data.data.semesters); }
    catch (e) { setError(getApiError(e)); }
  }, [courseId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  async function save(values) {
    setSubmitting(true); setError('');
    try { const r = await api.put(`/courses/${courseId}`, values); setCourse(r.data.data.course); setEditing(false); }
    catch (e) { setError(getApiError(e)); }
    finally { setSubmitting(false); }
  }
  async function remove() {
    try { await api.delete(`/courses/${courseId}`); router.replace('/courses'); }
    catch (e) { setError(getApiError(e)); }
  }
  function confirmDelete() {
    const message = 'Jadwal, tugas, catatan, dan sesi belajar yang terkait juga akan dihapus.';
    if (Platform.OS === 'web') { if (globalThis.confirm(`Hapus ${course.name}? ${message}`)) remove(); return; }
    Alert.alert('Hapus mata kuliah?', message, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: remove }]);
  }
  if (editing && course) return <CourseForm title="Ubah mata kuliah" initialValues={course} semesters={semesters} error={error} submitting={submitting} onSave={save} />;
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-2xl px-5 py-8">
    <Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    {error ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</Text> : null}
    {!course ? <Text className="py-8 text-center text-ink-600">Memuat mata kuliah...</Text> : <View className="overflow-hidden rounded-card bg-white shadow-sm">
      <View style={{ height: 12, backgroundColor: course.color || '#2563EB' }} />
      <View className="p-6"><Text className="text-2xl font-bold text-ink-900">{course.name}</Text>
        <Text className="mb-5 mt-2 text-sm text-ink-600">{course.courseCode || 'Tanpa kode'} · {course.credits} SKS</Text>
        <Text className="mb-2 text-xs font-semibold uppercase text-ink-600">Dosen pengampu</Text><Text className="mb-5 text-base text-ink-900">{course.lecturerName || 'Belum diisi'}</Text>
        <Text className="mb-2 text-xs font-semibold uppercase text-ink-600">Semester</Text><Text className="mb-6 text-base text-ink-900">{course.semesterName}</Text>
        <View className="flex-row flex-wrap gap-2"><AppButton label="Ubah" onPress={() => setEditing(true)} /><AppButton label="Hapus" variant="danger" onPress={confirmDelete} /></View>
      </View>
    </View>}
  </ScrollView>;
}
