import { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { AppButton } from '../../../src/components/AppButton';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';
import { colors } from '../../../src/design-system/tokens';

function updatedLabel(value) {
  if (!value) return 'Waktu perubahan tidak tersedia';
  return `Diperbarui ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))}`;
}
function NoteCard({ note, onOpen, onDelete }) {
  return <View className="mb-4 overflow-hidden rounded-card bg-white shadow-sm"><Pressable accessibilityRole="link" className="flex-row" onPress={onOpen}>
    <View style={{ width: 7, backgroundColor: note.courseColor || '#2563EB' }} /><View className="flex-1 p-5">
      <Text className="mb-2 text-lg font-bold text-ink-900">{note.title}</Text>
      <Text numberOfLines={3} className="text-sm leading-6 text-ink-600">{note.content}</Text>
      <View className="mt-3 flex-row flex-wrap items-center gap-2">{note.courseName ? <Text className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-brand-700">{note.courseName}</Text> : null}<Text className="text-xs text-ink-500">{updatedLabel(note.updatedAt)}</Text></View>
    </View>
  </Pressable><View className="flex-row gap-2 px-5 pb-4"><AppButton label="Baca" variant="secondary" onPress={onOpen} /><AppButton label="Hapus" variant="danger" onPress={onDelete} /></View></View>;
}

export default function NotesListScreen() {
  const [notes, setNotes] = useState([]); const [courses, setCourses] = useState([]); const [searchInput, setSearchInput] = useState(''); const [search, setSearch] = useState(''); const [courseFilter, setCourseFilter] = useState(''); const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  useEffect(() => { const timer = setTimeout(() => setSearch(searchInput.trim()), 250); return () => clearTimeout(timer); }, [searchInput]);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const params = { ...(search ? { q: search } : {}), ...(courseFilter === 'unassigned' ? { unassigned: 'true' } : courseFilter ? { courseId: courseFilter } : {}) };
      const [noteResponse, courseResponse] = await Promise.all([api.get('/notes', { params }), api.get('/courses')]);
      setNotes(noteResponse.data.data.notes); setCourses(courseResponse.data.data.courses);
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoading(false); }
  }, [search, courseFilter]);
  useFocusEffect(useCallback(() => { load(); }, [load]));
  async function remove(note) { try { await api.delete(`/notes/${note.noteId}`); await load(); } catch (e) { setError(getApiError(e)); } }
  function confirmDelete(note) {
    const message = `Hapus catatan “${note.title}”?`;
    if (Platform.OS === 'web') { if (globalThis.confirm(message)) remove(note); return; }
    Alert.alert('Hapus catatan?', message, [{ text: 'Batal', style: 'cancel' }, { text: 'Hapus', style: 'destructive', onPress: () => remove(note) }]);
  }
  const filters = [{ id: '', label: 'Semua mata kuliah' }, { id: 'unassigned', label: 'Tanpa mata kuliah' }, ...courses.map((c) => ({ id: String(c.courseId), label: c.name }))];
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-3xl px-4 py-6" keyboardShouldPersistTaps="handled">
    <Pressable accessibilityRole="link" className="mb-4 min-h-11 justify-center self-start" onPress={() => router.back()}><Text className="font-semibold text-brand-600">‹ Kembali</Text></Pressable>
    <View className="mb-5 flex-row items-center justify-between"><View className="mr-3 flex-1"><Text className="text-3xl font-bold text-ink-900">Catatan kuliah</Text><Text className="mt-1 text-sm text-ink-600">Simpan dan temukan kembali catatanmu.</Text></View><AppButton label="Tambah" onPress={() => router.push('/notes/new')} /></View>
    <View className="mb-5 rounded-card bg-white p-4 shadow-sm">
      <Text className="mb-2 text-sm font-semibold text-ink-900">Cari judul atau isi catatan</Text>
      <TextInput accessibilityLabel="Cari judul atau isi catatan" autoCapitalize="none" autoCorrect={false} className="min-h-12 rounded-xl border border-slate-200 bg-white px-4 text-base text-ink-900" onChangeText={setSearchInput} placeholder="Ketik kata yang ingin dicari" placeholderTextColor={colors.muted} value={searchInput} />
      <Text className="mb-2 mt-4 text-xs font-semibold uppercase text-ink-600">Filter mata kuliah</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}><View className="flex-row gap-2">{filters.map((f) => <Pressable key={f.id || 'all'} accessibilityRole="radio" accessibilityState={{ checked: courseFilter === f.id }} onPress={() => setCourseFilter(f.id)} className={`min-h-11 items-center justify-center rounded-full px-3 py-3 ${courseFilter === f.id ? 'bg-brand-600' : 'bg-slate-100'}`}><Text className={`text-xs font-semibold ${courseFilter === f.id ? 'text-white' : 'text-ink-900'}`}>{f.label}</Text></Pressable>)}</View></ScrollView>
    </View>
    {error ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</Text> : null}
    {loading ? <Text className="py-8 text-center text-ink-600">Memuat catatan...</Text> : null}
    {!loading && !notes.length ? <View className="rounded-card bg-white p-6"><Text className="mb-4 text-center text-ink-600">{search || courseFilter ? 'Tidak ada catatan yang cocok dengan pencarian atau filter.' : 'Belum ada catatan. Buat catatan pertamamu.'}</Text><AppButton label="Buat catatan" onPress={() => router.push('/notes/new')} /></View> : null}
    {!loading ? notes.map((note) => <NoteCard key={note.noteId} note={note} onOpen={() => router.push(`/notes/${note.noteId}`)} onDelete={() => confirmDelete(note)} />) : null}
  </ScrollView>;
}
