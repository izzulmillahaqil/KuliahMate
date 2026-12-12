import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= `test-only-${randomBytes(48).toString('base64url')}`;
const [{ createApp }, { createNoteService }] = await Promise.all([import('../src/app.js'), import('../src/modules/notes/note.service.js')]);

function fakeRepository() {
  const courses = new Map([['11', { userId: '1', name: 'Pemrograman', color: '#3478F6' }], ['22', { userId: '2', name: 'Statistika', color: '#22AA88' }]]);
  const notes = new Map(); let nextId = 1;
  const owned = (id, userId) => {
    const n = notes.get(String(id)); if (n?.userId !== userId) return null;
    const c = n.courseId ? courses.get(n.courseId) : null;
    return { ...n, courseName: c?.name ?? null, courseColor: c?.color ?? null };
  };
  return {
    async listByUser(userId, filters) {
      return [...notes.keys()].map((id) => owned(id, userId)).filter(Boolean)
        .filter((n) => !filters.q || n.title.toLocaleLowerCase().includes(filters.q.toLocaleLowerCase()) || n.content.toLocaleLowerCase().includes(filters.q.toLocaleLowerCase()))
        .filter((n) => !filters.courseId || n.courseId === filters.courseId)
        .filter((n) => filters.unassigned !== 'true' || n.courseId === null)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },
    async findById(id, userId) { return owned(id, userId); },
    async create(values) {
      if (values.courseId && courses.get(values.courseId)?.userId !== values.userId) { const e = new Error('Mata kuliah tidak ditemukan.'); e.status = 404; throw e; }
      const noteId = String(nextId++); const now = new Date().toISOString(); notes.set(noteId, { ...values, noteId, createdAt: now, updatedAt: now }); return owned(noteId, values.userId);
    },
    async update(values) {
      if (!owned(values.noteId, values.userId)) return null;
      if (values.courseId && courses.get(values.courseId)?.userId !== values.userId) { const e = new Error('Mata kuliah tidak ditemukan.'); e.status = 404; throw e; }
      notes.set(values.noteId, { ...notes.get(values.noteId), ...values, updatedAt: new Date(Date.now() + 1000).toISOString() }); return owned(values.noteId, values.userId);
    },
    async remove(id, userId) { if (!owned(id, userId)) return false; return notes.delete(String(id)); },
  };
}
async function startServer() {
  const authService = { async authenticate(token) { if (token === 'user-1' || token === 'user-2') return { user: { userId: token.slice(-1), fullName: 'Pengguna' }, sessionId: `session-${token}` }; const e = new Error('Sesi tidak valid.'); e.status = 401; throw e; } };
  const server = createApp({ authService, noteService: createNoteService(fakeRepository()) }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return { url: `http://127.0.0.1:${server.address().port}/api/v1/notes`, close: () => new Promise((resolve, reject) => { server.close((e) => e ? reject(e) : resolve()); server.closeAllConnections(); }) };
}
const request = (method, token, body) => ({ method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });

test('notes CRUD, content search, course filtering, and ownership', async (t) => {
  const server = await startServer(); t.after(server.close); const api = server.url;
  assert.equal((await fetch(api)).status, 401);
  assert.equal((await fetch(api, request('POST', 'user-1', { title: 'Kosong', content: ' ', courseId: null }))).status, 422);
  const firstResponse = await fetch(api, request('POST', 'user-1', { title: 'Algoritma', content: 'Catatan tentang pohon pencarian biner.', courseId: '11' }));
  assert.equal(firstResponse.status, 201);
  const first = (await firstResponse.json()).data.note;
  assert.equal(first.courseName, 'Pemrograman'); assert.ok(first.createdAt); assert.ok(first.updatedAt);
  const secondResponse = await fetch(api, request('POST', 'user-1', { title: 'Ringkasan', content: 'Materi jaringan komputer', courseId: null }));
  assert.equal(secondResponse.status, 201); const second = (await secondResponse.json()).data.note;
  assert.equal((await fetch(api, request('POST', 'user-1', { title: 'Milik orang lain', content: 'Isi', courseId: '22' }))).status, 404);
  const titleSearch = await fetch(`${api}?q=algoritma`, request('GET', 'user-1'));
  assert.deepEqual((await titleSearch.json()).data.notes.map((n) => n.noteId), [first.noteId]);
  const contentSearch = await fetch(`${api}?q=pohon`, request('GET', 'user-1'));
  assert.deepEqual((await contentSearch.json()).data.notes.map((n) => n.noteId), [first.noteId]);
  const courseFilter = await fetch(`${api}?courseId=11`, request('GET', 'user-1'));
  assert.deepEqual((await courseFilter.json()).data.notes.map((n) => n.noteId), [first.noteId]);
  const unassigned = await fetch(`${api}?unassigned=true`, request('GET', 'user-1'));
  assert.deepEqual((await unassigned.json()).data.notes.map((n) => n.noteId), [second.noteId]);
  assert.equal((await fetch(`${api}?courseId=11&unassigned=true`, request('GET', 'user-1'))).status, 422);
  assert.equal((await fetch(`${api}/${first.noteId}`, request('GET', 'user-1'))).status, 200);
  assert.equal((await fetch(`${api}/${first.noteId}`, request('GET', 'user-2'))).status, 404);
  const updated = await fetch(`${api}/${first.noteId}`, request('PUT', 'user-1', { title: 'Algoritma Lanjut', content: 'Beban komputasi pohon seimbang.', courseId: null }));
  assert.equal(updated.status, 200); const edited = (await updated.json()).data.note;
  assert.equal(edited.title, 'Algoritma Lanjut'); assert.equal(edited.courseId, null); assert.ok(edited.updatedAt >= first.updatedAt);
  assert.equal((await fetch(`${api}/${first.noteId}`, request('PUT', 'user-2', { title: 'Akses ilegal', content: 'Isi', courseId: null }))).status, 404);
  assert.equal((await fetch(`${api}/${first.noteId}`, request('DELETE', 'user-2'))).status, 404);
  assert.equal((await fetch(`${api}/${first.noteId}`, request('DELETE', 'user-1'))).status, 200);
  assert.equal((await fetch(`${api}/${first.noteId}`, request('GET', 'user-1'))).status, 404);
});
