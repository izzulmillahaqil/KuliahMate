import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= `test-only-${randomBytes(48).toString('base64url')}`;
const [{ createApp }, { createTaskService }] = await Promise.all([import('../src/app.js'), import('../src/modules/tasks/task.service.js')]);

function fakeRepository() {
  const courses = new Map([['11', { userId: '1', name: 'Pemrograman', color: '#3478F6' }], ['22', { userId: '2', name: 'Statistika', color: '#22AA88' }]]);
  const tasks = new Map(); let nextId = 1;
  const owned = (id, userId) => {
    const task = tasks.get(String(id)); if (task?.userId !== userId) return null;
    const course = task.courseId ? courses.get(task.courseId) : null;
    return { ...task, courseName: course?.name ?? null, courseColor: course?.color ?? null };
  };
  return {
    async listByUser(userId, filters = {}) {
      return [...tasks.keys()].map((id) => owned(id, userId)).filter(Boolean)
        .filter((t) => !filters.status || t.status === filters.status)
        .filter((t) => !filters.taskType || t.taskType === filters.taskType)
        .filter((t) => !filters.priority || t.priority === filters.priority)
        .filter((t) => !filters.courseId || t.courseId === filters.courseId)
        .sort((a, b) => (a.dueAt ?? '9999').localeCompare(b.dueAt ?? '9999'));
    },
    async findById(id, userId) { return owned(id, userId); },
    async create(values) {
      if (values.courseId && courses.get(values.courseId)?.userId !== values.userId) { const e = new Error(); e.status = 404; throw e; }
      const taskId = String(nextId++); tasks.set(taskId, { ...values, taskId }); return owned(taskId, values.userId);
    },
    async update(values) {
      if (!owned(values.taskId, values.userId)) return null;
      if (values.courseId && courses.get(values.courseId)?.userId !== values.userId) { const e = new Error(); e.status = 404; throw e; }
      tasks.set(values.taskId, { ...tasks.get(values.taskId), ...values }); return owned(values.taskId, values.userId);
    },
    async updateStatus(taskId, status, userId) { if (!owned(taskId, userId)) return null; tasks.set(taskId, { ...tasks.get(taskId), status }); return owned(taskId, userId); },
    async remove(taskId, userId) { if (!owned(taskId, userId)) return false; return tasks.delete(String(taskId)); },
  };
}
async function startServer() {
  const authService = { async authenticate(token) { if (token === 'user-1' || token === 'user-2') return { user: { userId: token.slice(-1), fullName: 'Pengguna' }, sessionId: `session-${token}` }; const e = new Error('Sesi tidak valid.'); e.status = 401; throw e; } };
  const server = createApp({ authService, taskService: createTaskService(fakeRepository()) }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { url: `http://127.0.0.1:${server.address().port}/api/v1/tasks`, close: () => new Promise((resolve, reject) => { server.close((e) => e ? reject(e) : resolve()); server.closeAllConnections(); }) };
}
const request = (method, token, body) => ({ method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

test('task CRUD, filters, deadline validation, status updates, and ownership', async (t) => {
  const server = await startServer(); t.after(server.close); const api = server.url;
  assert.equal((await fetch(api)).status, 401);
  const payload = { title: 'Makalah Etika', description: 'Bab satu sampai tiga', taskType: 'tugas', dueAt: '2027-01-15T16:00:00.000Z', priority: 'tinggi', courseId: '11' };
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, dueAt: 'waktu salah' }))).status, 422);
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, taskType: 'ujian' })).then((r) => r.status)), 201);
  const createdResponse = await fetch(api, request('POST', 'user-1', payload)); assert.equal(createdResponse.status, 201);
  const task = (await createdResponse.json()).data.task; assert.equal(task.status, 'belum'); assert.equal(task.courseName, 'Pemrograman');
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, courseId: '22' }))).status, 404);
  const filtered = await fetch(`${api}?taskType=tugas&priority=tinggi&courseId=11`, request('GET', 'user-1'));
  assert.equal((await filtered.json()).data.tasks.length, 1);
  assert.equal((await fetch(`${api}?status=tidak-valid`, request('GET', 'user-1'))).status, 422);
  assert.equal((await fetch(`${api}/${task.taskId}/status`, request('PATCH', 'user-1', { status: 'tidak-valid' }))).status, 422);
  const earlier = await fetch(api, request('POST', 'user-1', { ...payload, title: 'Kuis lebih awal', taskType: 'kuis', dueAt: '2027-01-10T16:00:00.000Z' }));
  assert.equal(earlier.status, 201);
  const ordered = (await (await fetch(`${api}?sort=deadline`, request('GET', 'user-1'))).json()).data.tasks;
  assert.equal(ordered[0].title, 'Kuis lebih awal');
  assert.equal((await fetch(`${api}/${task.taskId}`, request('GET', 'user-1'))).status, 200);
  assert.equal((await fetch(`${api}/${task.taskId}`, request('GET', 'user-2'))).status, 404);
  const updated = await fetch(`${api}/${task.taskId}`, request('PUT', 'user-1', { ...payload, title: 'Makalah Revisi', taskType: 'proyek' }));
  assert.equal(updated.status, 200); assert.equal((await updated.json()).data.task.taskType, 'proyek');
  const status = await fetch(`${api}/${task.taskId}/status`, request('PATCH', 'user-1', { status: 'selesai' }));
  assert.equal(status.status, 200); assert.equal((await status.json()).data.task.status, 'selesai');
  assert.equal((await fetch(`${api}/${task.taskId}/status`, request('PATCH', 'user-2', { status: 'selesai' }))).status, 404);
  assert.equal((await fetch(`${api}/${task.taskId}`, request('PUT', 'user-2', { ...payload, courseId: '22' }))).status, 404);
  assert.equal((await fetch(`${api}/${task.taskId}`, request('DELETE', 'user-2'))).status, 404);
  assert.equal((await fetch(`${api}/${task.taskId}`, request('DELETE', 'user-1'))).status, 200);
  assert.equal((await fetch(`${api}/${task.taskId}`, request('GET', 'user-1'))).status, 404);
});
