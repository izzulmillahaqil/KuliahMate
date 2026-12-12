import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= `test-only-${randomBytes(48).toString('base64url')}`;
const [{ createApp }, { createDashboardService }] = await Promise.all([import('../src/app.js'), import('../src/modules/dashboard/dashboard.service.js')]);

function dashboardRepository() {
  const databaseRecords = {
    summary: { fullName: 'Ayu Putri', activeSemester: 'Ganjil 2026/2027', totalCourses: 5, totalTasks: 8, completedTasks: 3, pendingTasks: 5, overdueTasks: 2 },
    today: { date: '2026-12-12', dayName: 'Sabtu', schedules: [{ scheduleId: '50', courseName: 'Basis Data', startsAt: '09:00', endsAt: '10:40' }] },
    upcoming: { assignments: [{ taskId: '70', title: 'Laporan Praktikum' }], exams: [{ taskId: '71', title: 'Ujian Jaringan' }] },
    weeklyActivity: { timeZone: 'Asia/Jakarta', activity: [{ date: '2026-12-12', dayName: 'Sabtu', sessionCount: 2, studyMinutes: 90 }] },
  };
  return {
    async summary(userId) { assert.equal(userId, '1'); return databaseRecords.summary; },
    async today(userId) { assert.equal(userId, '1'); return databaseRecords.today; },
    async upcoming(userId) { assert.equal(userId, '1'); return databaseRecords.upcoming; },
    async weeklyActivity(userId) { assert.equal(userId, '1'); return databaseRecords.weeklyActivity; },
  };
}
async function startServer() {
  const authService = { async authenticate(token) { if (token === 'user-1') return { user: { userId: '1', fullName: 'Ayu Putri' }, sessionId: 'session-1' }; const error = new Error('Sesi tidak valid.'); error.status = 401; throw error; } };
  const server = createApp({ authService, dashboardService: createDashboardService(dashboardRepository()) }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { url: `http://127.0.0.1:${server.address().port}/api/v1/dashboard`, close: () => new Promise((resolve, reject) => { server.close((e) => e ? reject(e) : resolve()); server.closeAllConnections(); }) };
}

test('dashboard endpoints return scoped summaries, today, upcoming, and weekly statistics', async (t) => {
  const server = await startServer(); t.after(server.close);
  assert.equal((await fetch(`${server.url}/summary`)).status, 401);
  const options = { headers: { Authorization: 'Bearer user-1' } };
  const summary = (await (await fetch(`${server.url}/summary`, options)).json()).data.summary;
  assert.equal(summary.fullName, 'Ayu Putri');
  assert.equal(summary.totalCourses, 5);
  assert.equal(summary.completedTasks, 3);
  assert.equal(summary.pendingTasks, 5);
  assert.equal(summary.overdueTasks, 2);
  assert.equal(summary.assignmentCompletionPercentage, 38);
  const today = (await (await fetch(`${server.url}/today`, options)).json()).data.today;
  assert.equal(today.schedules[0].courseName, 'Basis Data');
  const upcoming = (await (await fetch(`${server.url}/upcoming`, options)).json()).data.upcoming;
  assert.equal(upcoming.assignments[0].title, 'Laporan Praktikum');
  assert.equal(upcoming.exams[0].title, 'Ujian Jaringan');
  const statistics = (await (await fetch(`${server.url}/statistics`, options)).json()).data.statistics;
  assert.equal(statistics.activity[0].sessionCount, 2);
  assert.equal(statistics.activity[0].studyMinutes, 90);
});

test('completion percentage uses database counts and returns zero for an empty account', async () => {
  const service = createDashboardService({
    async summary() { return { totalTasks: 0, completedTasks: 0 }; },
  });
  assert.equal((await service.summary('9')).assignmentCompletionPercentage, 0);
});
