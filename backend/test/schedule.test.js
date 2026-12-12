import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= `test-only-${randomBytes(48).toString('base64url')}`;
const [{ createApp }, { createScheduleService }] = await Promise.all([import('../src/app.js'), import('../src/modules/schedules/schedule.service.js')]);

function fakeRepository() {
  const ownedCourses = new Map([['11', '1'], ['22', '2']]); const schedules = new Map(); let nextId = 1;
  const owned = (id, userId) => { const value = schedules.get(String(id)); return value?.userId === userId && ownedCourses.get(value.courseId) === userId ? { ...value, courseName: 'Pemrograman', courseCode: 'IF101', courseColor: '#3478F6' } : null; };
  const overlaps = (v, except) => [...schedules.values()].some((s) => s.userId === v.userId && s.dayOfWeek === v.dayOfWeek && s.scheduleId !== except && v.startsAt < s.endsAt && v.endsAt > s.startsAt);
  const clash = () => { const e = new Error('Bentrok'); e.status = 409; throw e; };
  return {
    async listByUser(userId) { return [...schedules.keys()].map((id) => owned(id, userId)).filter(Boolean); },
    async findById(id, userId) { return owned(id, userId); },
    async create(v) { if (ownedCourses.get(v.courseId) !== v.userId) { const e = new Error(); e.code = 'ER_NO_REFERENCED_ROW_2'; throw e; } if (overlaps(v)) clash(); const scheduleId = String(nextId++); schedules.set(scheduleId, { ...v, scheduleId }); return owned(scheduleId, v.userId); },
    async update(v) { if (!owned(v.scheduleId, v.userId)) return null; if (ownedCourses.get(v.courseId) !== v.userId) { const e = new Error(); e.code = 'ER_NO_REFERENCED_ROW_2'; throw e; } if (overlaps(v, v.scheduleId)) clash(); schedules.set(v.scheduleId, { ...schedules.get(v.scheduleId), ...v }); return owned(v.scheduleId, v.userId); },
    async remove(id, userId) { if (!owned(id, userId)) return false; return schedules.delete(String(id)); },
  };
}
async function startServer() {
  const authService = { async authenticate(token) { if (token === 'user-1' || token === 'user-2') return { user: { userId: token.slice(-1), fullName: 'Pengguna' }, sessionId: `session-${token}` }; const e = new Error('Sesi tidak valid.'); e.status = 401; throw e; } };
  const server = createApp({ authService, scheduleService: createScheduleService(fakeRepository()) }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { url: `http://127.0.0.1:${server.address().port}/api/v1/schedules`, close: () => new Promise((resolve, reject) => { server.close((e) => e ? reject(e) : resolve()); server.closeAllConnections(); }) };
}
const request = (method, token, body) => ({ method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

test('schedule CRUD, time validation, overlap detection, and ownership', async (t) => {
  const server = await startServer(); t.after(server.close); const api = server.url;
  assert.equal((await fetch(api)).status, 401);
  const payload = { courseId: '11', dayOfWeek: 1, startsAt: '08:00', endsAt: '09:30', classroom: 'Gedung A 201' };
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, startsAt: '09:30', endsAt: '08:00' }))).status, 422);
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, courseId: '22' }))).status, 404);
  const createdResponse = await fetch(api, request('POST', 'user-1', payload)); assert.equal(createdResponse.status, 201);
  const schedule = (await createdResponse.json()).data.schedule;
  assert.equal(schedule.dayOfWeek, 1); assert.equal(schedule.courseName, 'Pemrograman'); assert.equal(schedule.courseColor, '#3478F6');
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, startsAt: '09:00', endsAt: '10:00' }))).status, 409);
  const adjoining = await fetch(api, request('POST', 'user-1', { ...payload, startsAt: '09:30', endsAt: '10:30' })); assert.equal(adjoining.status, 201);
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, dayOfWeek: 8 }))).status, 422);
  assert.equal((await fetch(api, request('POST', 'user-2', { ...payload, courseId: '22' }))).status, 201);
  assert.equal((await (await fetch(api, request('GET', 'user-1'))).json()).data.schedules.length, 2);
  assert.equal((await fetch(`${api}/${schedule.scheduleId}`, request('GET', 'user-1'))).status, 200);
  assert.equal((await fetch(`${api}/${schedule.scheduleId}`, request('GET', 'user-2'))).status, 404);
  const updated = await fetch(`${api}/${schedule.scheduleId}`, request('PUT', 'user-1', { ...payload, dayOfWeek: 2, startsAt: '10:00', endsAt: '11:00' }));
  assert.equal(updated.status, 200); assert.equal((await updated.json()).data.schedule.dayOfWeek, 2);
  assert.equal((await fetch(`${api}/${schedule.scheduleId}`, request('PUT', 'user-2', { ...payload, courseId: '22' }))).status, 404);
  assert.equal((await fetch(`${api}/${schedule.scheduleId}`, request('DELETE', 'user-2'))).status, 404);
  assert.equal((await fetch(`${api}/${schedule.scheduleId}`, request('DELETE', 'user-1'))).status, 200);
  assert.equal((await fetch(`${api}/${schedule.scheduleId}`, request('GET', 'user-1'))).status, 404);
});
