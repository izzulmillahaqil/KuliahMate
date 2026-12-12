import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= `test-only-${randomBytes(48).toString('base64url')}`;
const [{ createApp }, { createCourseService }] = await Promise.all([import('../src/app.js'), import('../src/modules/courses/course.service.js')]);

function fakeRepository() {
  const semesters = new Map([['10', { userId: '1', name: 'Ganjil 2026' }], ['20', { userId: '2', name: 'Ganjil 2026' }]]);
  const courses = new Map(); let nextId = 1;
  const owned = (id, userId) => { const c = courses.get(String(id)); return c?.userId === userId && semesters.get(c.semesterId)?.userId === userId ? { ...c, semesterName: semesters.get(c.semesterId).name } : null; };
  const duplicate = (v, skip) => v.courseCode && [...courses.values()].some((c) => c.courseId !== skip && c.userId === v.userId && c.semesterId === v.semesterId && c.courseCode?.toUpperCase() === v.courseCode.toUpperCase());
  return {
    async listByUser(userId) { return [...courses.keys()].map((id) => owned(id, userId)).filter(Boolean); },
    async findById(id, userId) { return owned(id, userId); },
    async create(v) {
      if (semesters.get(v.semesterId)?.userId !== v.userId) { const e = new Error(); e.code = 'ER_NO_REFERENCED_ROW_2'; throw e; }
      if (duplicate(v)) { const e = new Error(); e.code = 'ER_DUP_ENTRY'; throw e; }
      const courseId = String(nextId++); courses.set(courseId, { ...v, courseId }); return owned(courseId, v.userId);
    },
    async update(v) {
      if (!owned(v.courseId, v.userId)) return null;
      if (semesters.get(v.semesterId)?.userId !== v.userId) { const e = new Error(); e.code = 'ER_NO_REFERENCED_ROW_2'; throw e; }
      if (duplicate(v, v.courseId)) { const e = new Error(); e.code = 'ER_DUP_ENTRY'; throw e; }
      courses.set(v.courseId, { ...courses.get(v.courseId), ...v }); return owned(v.courseId, v.userId);
    },
    async remove(id, userId) { if (!owned(id, userId)) return false; return courses.delete(String(id)); },
  };
}
async function startServer() {
  const authService = { async authenticate(token) { if (token === 'user-1' || token === 'user-2') return { user: { userId: token.slice(-1), fullName: 'Pengguna' }, sessionId: `session-${token}` }; const e = new Error('Sesi tidak valid.'); e.status = 401; throw e; } };
  const server = createApp({ authService, courseService: createCourseService(fakeRepository()) }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { url: `http://127.0.0.1:${server.address().port}/api/v1/courses`, close: () => new Promise((resolve, reject) => { server.close((e) => e ? reject(e) : resolve()); server.closeAllConnections(); }) };
}
const request = (method, token, body) => ({ method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

test('course CRUD, validation, duplicate codes, and ownership', async (t) => {
  const server = await startServer(); t.after(server.close); const api = server.url;
  assert.equal((await fetch(api)).status, 401);
  const payload = { courseCode: 'if101', name: 'Dasar Pemrograman', lecturerName: 'Ibu Ayu', credits: 3, color: '#3478F6', semesterId: '10' };
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, credits: 0 }))).status, 422);
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, semesterId: '20' }))).status, 404);
  const response = await fetch(api, request('POST', 'user-1', payload)); assert.equal(response.status, 201);
  const course = (await response.json()).data.course; assert.equal(course.courseCode, 'IF101'); assert.equal(course.semesterName, 'Ganjil 2026');
  assert.equal((await fetch(api, request('POST', 'user-1', { ...payload, courseCode: 'IF101' }))).status, 409);
  assert.equal((await fetch(api, request('POST', 'user-2', { ...payload, semesterId: '20' }))).status, 201);
  const list = await fetch(api, request('GET', 'user-1')); assert.equal((await list.json()).data.courses.length, 1);
  assert.equal((await fetch(`${api}/${course.courseId}`, request('GET', 'user-1'))).status, 200);
  assert.equal((await fetch(`${api}/${course.courseId}`, request('GET', 'user-2'))).status, 404);
  const updated = await fetch(`${api}/${course.courseId}`, request('PUT', 'user-1', { ...payload, name: 'Dasar Pemrograman Revisi', credits: 4 }));
  assert.equal(updated.status, 200); assert.equal((await updated.json()).data.course.credits, 4);
  assert.equal((await fetch(`${api}/${course.courseId}`, request('PUT', 'user-2', { ...payload, semesterId: '20' }))).status, 404);
  assert.equal((await fetch(`${api}/${course.courseId}`, request('DELETE', 'user-2'))).status, 404);
  assert.equal((await fetch(`${api}/${course.courseId}`, request('DELETE', 'user-1'))).status, 200);
  assert.equal((await fetch(`${api}/${course.courseId}`, request('GET', 'user-1'))).status, 404);
});
