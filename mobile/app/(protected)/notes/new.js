import { useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { router } from 'expo-router';
import { NoteForm } from '../../../src/components/NoteForm';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

export default function NewNoteScreen() {
  const [courses, setCourses] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState(''); const [submitting, setSubmitting] = useState(false);
  useEffect(() => { api.get('/courses').then((r) => setCourses(r.data.data.courses)).catch((e) => setError(getApiError(e))).finally(() => setLoading(false)); }, []);
  async function save(values) { setSubmitting(true); setError(''); try { const r = await api.post('/notes', values); router.replace(`/notes/${r.data.data.note.noteId}`); } catch (e) { setError(getApiError(e)); } finally { setSubmitting(false); } }
  if (loading) return <View className="flex-1 items-center justify-center bg-surface"><Text className="text-ink-600">Memuat mata kuliah...</Text></View>;
  return <NoteForm title="Buat catatan" courses={courses} error={error} submitting={submitting} onSave={save} />;
}
