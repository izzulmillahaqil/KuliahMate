import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useAuth } from '../../src/auth/AuthProvider';
import { getApiError } from '../../src/auth/form-validation';
import { AppButton } from '../../src/components/AppButton';
import { api } from '../../src/lib/api';

function greeting() {
  const hour = new Date().getHours();
  if (hour < 11) return 'Selamat pagi';
  if (hour < 15) return 'Selamat siang';
  if (hour < 19) return 'Selamat sore';
  return 'Selamat malam';
}
function firstName(name) { return name?.trim().split(/\s+/)[0] || 'Mahasiswa'; }
function formatTime(value) {
  return new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(`1970-01-01T${value}Z`));
}
function formatDate(value) {
  return value ? new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value)) : '';
}

function MetricCard({ label, value, tone = 'text-ink-900' }) {
  return <View className="mb-3 w-[48.5%] rounded-2xl bg-white p-4 shadow-sm"><Text className="text-xs text-ink-600">{label}</Text><Text className={`mt-1 text-2xl font-bold ${tone}`}>{value}</Text></View>;
}
function SectionTitle({ title, action, onPress }) {
  return <View className="mb-3 flex-row items-center justify-between"><Text className="text-xl font-bold text-ink-900">{title}</Text>{action ? <Pressable accessibilityRole="link" className="min-h-11 justify-center px-2" onPress={onPress}><Text className="text-sm font-semibold text-brand-700">{action}</Text></Pressable> : null}</View>;
}
function UpcomingCard({ task }) {
  return <View className="mb-3 flex-row overflow-hidden rounded-xl bg-white shadow-sm"><View style={{ width: 6, backgroundColor: task.courseColor || '#2563EB' }} /><View className="flex-1 p-3"><Text className="font-semibold text-ink-900">{task.title}</Text><Text className="mt-1 text-xs text-ink-600">{formatDate(task.dueAt)}{task.courseName ? ` · ${task.courseName}` : ''}</Text></View></View>;
}

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [logoutError, setLogoutError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadDashboard = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [summaryResponse, todayResponse, upcomingResponse, statisticsResponse] = await Promise.all([
        api.get('/dashboard/summary'), api.get('/dashboard/today'), api.get('/dashboard/upcoming'), api.get('/dashboard/statistics'),
      ]);
      setDashboard({
        summary: summaryResponse.data.data.summary,
        today: todayResponse.data.data.today,
        upcoming: upcomingResponse.data.data.upcoming,
        statistics: statisticsResponse.data.data.statistics,
      });
    } catch (requestError) { setError(getApiError(requestError)); }
    finally { setLoading(false); }
  }, []);
  useFocusEffect(useCallback(() => { loadDashboard(); }, [loadDashboard]));

  async function handleLogout() {
    setSubmitting(true); setLogoutError('');
    try { await logout(); router.replace('/login'); }
    catch (requestError) { setLogoutError(getApiError(requestError)); }
    finally { setSubmitting(false); }
  }

  const summary = dashboard?.summary;
  const activity = dashboard?.statistics?.activity ?? [];
  const maxSessions = Math.max(1, ...activity.map((day) => day.sessionCount));
  return <ScrollView className="flex-1 bg-surface" contentContainerClassName="mx-auto w-full max-w-5xl px-4 py-6">
    <View className="mb-5 flex-row items-start justify-between"><View className="mr-3 flex-1"><Text className="text-3xl font-bold text-ink-900">{greeting()}, {firstName(summary?.fullName || user?.fullName)}</Text><Text className="mt-1 text-sm text-ink-600">Ringkasan kegiatan kuliahmu.</Text></View><Pressable accessibilityRole="button" accessibilityState={{ disabled: submitting }} className="rounded-xl border border-slate-200 bg-white px-4 py-3" disabled={submitting} onPress={handleLogout}><Text className="font-semibold text-ink-900">{submitting ? 'Memproses...' : 'Keluar'}</Text></Pressable></View>
    {logoutError ? <Text accessibilityRole="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{logoutError}</Text> : null}
    {loading && !dashboard ? <View className="rounded-card bg-white p-6"><Text className="text-center text-ink-600">Memuat ringkasan akademik...</Text></View> : null}
    {error ? <View className="mb-5 rounded-card bg-white p-5"><Text accessibilityRole="alert" className="mb-4 text-sm text-red-700">{error}</Text><AppButton label="Coba lagi" onPress={loadDashboard} /></View> : null}
    {summary ? <>
      {loading ? <Text className="mb-3 text-center text-xs text-ink-500">Memperbarui data...</Text> : null}
      <View className="mb-5 rounded-card bg-white p-5 shadow-sm"><Text className="text-xs font-semibold uppercase text-ink-600">Semester aktif</Text><Text className="mt-1 text-xl font-bold text-ink-900">{summary.activeSemester || 'Belum ada semester aktif'}</Text>{!summary.activeSemester ? <Pressable accessibilityRole="link" className="mt-3 min-h-11 justify-center self-start" onPress={() => router.push('/semesters/new')}><Text className="font-semibold text-brand-700">Tambah semester</Text></Pressable> : null}</View>
      <View className="mb-2 flex-row flex-wrap justify-between"><MetricCard label="Mata kuliah" value={summary.totalCourses} /><MetricCard label="Tugas selesai" value={summary.completedTasks} tone="text-green-700" /><MetricCard label="Belum selesai" value={summary.pendingTasks} tone="text-brand-700" /><MetricCard label="Terlambat" value={summary.overdueTasks} tone={summary.overdueTasks ? 'text-red-700' : 'text-ink-900'} /></View>
      <View className="mb-6 rounded-card bg-white p-5 shadow-sm"><View className="mb-3 flex-row items-center justify-between"><Text className="font-semibold text-ink-900">Penyelesaian tugas</Text><Text className="text-lg font-bold text-brand-700">{summary.assignmentCompletionPercentage}%</Text></View><View className="h-3 overflow-hidden rounded-full bg-slate-100"><View style={{ width: `${summary.assignmentCompletionPercentage}%`, height: '100%', backgroundColor: '#2563eb' }} /></View></View>

      <View className="mb-6 rounded-card bg-white p-5 shadow-sm"><SectionTitle title={`Jadwal hari ini · ${dashboard.today.dayName}`} action="Lihat jadwal" onPress={() => router.push('/schedules')} />
        {dashboard.today.schedules.length ? dashboard.today.schedules.map((item) => <View key={item.scheduleId} className="mb-3 flex-row overflow-hidden rounded-xl bg-surface"><View style={{ width: 7, backgroundColor: item.courseColor || '#2563EB' }} /><View className="flex-1 p-3"><Text className="font-bold text-ink-900">{formatTime(item.startsAt)}–{formatTime(item.endsAt)} · {item.courseName}</Text><Text className="mt-1 text-sm text-ink-600">{item.classroom || 'Ruang belum ditentukan'}{item.courseCode ? ` · ${item.courseCode}` : ''}</Text></View></View>) : <Text className="py-3 text-center text-sm text-ink-600">Tidak ada kelas terjadwal hari ini.</Text>}
      </View>

      <View className="mb-6 rounded-card bg-white p-5 shadow-sm"><SectionTitle title="Tugas mendatang" action="Lihat semua" onPress={() => router.push('/tasks')} />
        {dashboard.upcoming.assignments.length ? dashboard.upcoming.assignments.slice(0, 5).map((task) => <UpcomingCard key={task.taskId} task={task} />) : <Text className="py-3 text-center text-sm text-ink-600">Belum ada tugas dengan tenggat dalam tujuh hari ke depan.</Text>}
      </View>

      <View className="mb-6 rounded-card bg-white p-5 shadow-sm"><SectionTitle title="Ujian mendatang" action="Lihat semua" onPress={() => router.push('/tasks')} />
        {dashboard.upcoming.exams.length ? dashboard.upcoming.exams.slice(0, 5).map((task) => <UpcomingCard key={task.taskId} task={task} />) : <Text className="py-3 text-center text-sm text-ink-600">Belum ada ujian dengan tenggat dalam tujuh hari ke depan.</Text>}
      </View>

      <View className="mb-6 rounded-card bg-white p-5 shadow-sm"><SectionTitle title="Aktivitas belajar minggu ini" action="Statistik lengkap" onPress={() => router.push('/statistics')} />
        {activity.some((day) => day.sessionCount > 0) ? <><View className="h-36 flex-row items-end justify-between gap-2">{activity.map((day) => <View key={day.date} className="flex-1 items-center"><Text className="mb-1 text-[10px] text-ink-600">{day.sessionCount || ''}</Text><View className="w-3/5 rounded-t-md bg-brand-500" style={{ height: day.sessionCount ? Math.max(8, (day.sessionCount / maxSessions) * 88) : 3 }} /><Text className="mt-2 text-[10px] font-medium text-ink-600">{day.dayName.slice(0, 3)}</Text></View>)}</View><Text className="mt-2 text-center text-xs text-ink-600">Jumlah sesi belajar per hari · menit tercatat: {activity.reduce((sum, day) => sum + day.studyMinutes, 0)}</Text></> : <Text className="py-4 text-center text-sm text-ink-600">Belum ada sesi belajar tercatat dalam tujuh hari terakhir.</Text>}
      </View>
    </> : null}

    <View className="mb-5 rounded-card bg-white p-5 shadow-sm"><Text className="mb-3 text-lg font-bold text-ink-900">Menu akademik</Text><View className="flex-row flex-wrap gap-2"><AppButton label="Semester" variant="secondary" onPress={() => router.push('/semesters')} /><AppButton label="Statistik" variant="secondary" onPress={() => router.push('/statistics')} /><AppButton label="Profil" variant="secondary" onPress={() => router.push('/profile')} /><AppButton label="Pengaturan" variant="secondary" onPress={() => router.push('/settings')} /></View></View>
  </ScrollView>;
}
