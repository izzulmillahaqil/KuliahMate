import { useCallback, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { AppButton } from '../../../src/components/AppButton';
import { NoteForm } from '../../../src/components/NoteForm';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

function dateLabel(value) { return value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeStyle: 'short' }).format(new Date(value)) : 'Waktu tidak tersedia'; }

export default function NoteDetailsScreen() {
  const { id } = useLocalSearchParams(); const noteId = Array.isArray(id) ? id[0] : id;
  const [note, setNote] = useState(null); const [courses, setCourses] = useState([]); const [error, setError] = useState(''); const [editing, setEditing] = useState(false); const [submitting, setSubmitting] = useState(false);
  const load = useCallback(async () => { setError(''); try { const [n, c] = await Promise.all([api.get(`/notes/${noteId}`), api.get('/courses')]); setNote(n.data.data.note); setCourses(c.data.data.courses); } catch (e) { setError(getApiError(e)); } }, [noteId]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  async function save(values) { setSubmitting(true); setError(''); try { const r = await api.put(`/notes/${noteId}`, values); setNote(r.data.data.note); setEditing(false); } catch (e) { setError(getApiError(e)); } finally { setSubmitting(false); } }
  async function remove() { try { await api.delete(`/notes/${noteId}`); router.replace('/notes'); } catch (e) { setError(getApiError(e)); } }
  function confirmDelete() { const message = `Hapus catatan “${note.title}”?`; if (Platform.OS === 'web') { if (globalThis.confirm(message)) remove(); return; } Alert.alert('Hapus catatan?', message, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: remove }]); }
  if (editing && note) return <NoteForm title="Ubah catatan" initialValues={note} courses={courses} error={error} submitting={submitting} onSave={save} />;
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-3xl px-5 py-8">
    <Pressable accessibilityRole="link" className="mb-5 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    {error ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</Text> : null}
    {!note ? <Text className="py-8 text-center text-ink-600">Memuat catatan...</Text> : <View className="overflow-hidden rounded-card bg-white shadow-sm">
      <View style={{ height: 9, backgroundColor: note.courseColor || '#2563EB' }} />
      <View className="p-6 md:p-8"><Text className="mb-2 text-2xl font-bold leading-8 text-ink-900">{note.title}</Text>
        {note.courseName ? <Text className="mb-4 min-h-11 justify-center self-start rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-brand-700">{note.courseName}</Text> : <Text className="mb-4 text-sm text-ink-600">Tanpa mata kuliah</Text>}
        <Text className="mb-1 text-xs text-ink-500">Dibuat {dateLabel(note.createdAt)}</Text><Text className="mb-6 text-xs text-ink-500">Terakhir diperbarui {dateLabel(note.updatedAt)}</Text>
        <Text selectable className="mb-7 text-base leading-7 text-ink-900">{note.content}</Text>
        <View className="flex-row gap-2"><AppButton label="Ubah catatan" onPress={() => setEditing(true)} /><AppButton label="Hapus" variant="danger" onPress={confirmDelete} /></View>
      </View>
    </View>}
  </ScrollView>;
}
