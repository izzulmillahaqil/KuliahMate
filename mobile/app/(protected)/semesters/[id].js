import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { SemesterForm } from '../../../src/components/SemesterForm';
import { AppButton } from '../../../src/components/AppButton';
import { api } from '../../../src/lib/api';
import { getApiError } from '../../../src/auth/form-validation';

export default function EditSemesterScreen() {
  const { id } = useLocalSearchParams();
  const [semester, setSemester] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    api.get(`/semesters/${id}`)
      .then((response) => { if (mounted) setSemester(response.data.data.semester); })
      .catch((requestError) => { if (mounted) setError(getApiError(requestError)); })
      .finally(() => { if (mounted) setLoading(false); });
    return () => { mounted = false; };
  }, [id]);

  async function save(values) {
    setSubmitting(true);
    setError('');
    try {
      await api.put(`/semesters/${id}`, values);
      router.replace('/semesters');
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <View className="flex-1 items-center justify-center bg-surface"><Text className="text-ink-600">Memuat semester...</Text></View>;
  }
  if (!semester) {
    return (
      <View className="flex-1 items-center justify-center bg-surface px-6">
        <Text accessibilityRole="alert" className="mb-4 text-center text-red-700">{error || 'Semester tidak ditemukan.'}</Text>
        <AppButton label="Kembali ke daftar" onPress={() => router.replace('/semesters')} />
      </View>
    );
  }
  return <SemesterForm title="Ubah semester" initialValues={semester} error={error} submitting={submitting} onSave={save} />;
}
