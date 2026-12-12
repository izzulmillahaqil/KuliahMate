import { useState } from 'react';
import { router } from 'expo-router';
import { SemesterForm } from '../../../src/components/SemesterForm';
import { getApiError } from '../../../src/auth/form-validation';
import { api } from '../../../src/lib/api';

export default function NewSemesterScreen() {
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function save(values) {
    setSubmitting(true);
    setError('');
    try {
      await api.post('/semesters', values);
      router.replace('/semesters');
    } catch (requestError) {
      setError(getApiError(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return <SemesterForm title="Tambah semester" error={error} submitting={submitting} onSave={save} />;
}
