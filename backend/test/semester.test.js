import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { once } from 'node:events';
import { test } from 'node:test';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET ??= `test-only-${randomBytes(48).toString('base64url')}`;

const [{ createApp }, { createSemesterService }] = await Promise.all([
  import('../src/app.js'),
  import('../src/modules/semesters/semester.service.js'),
]);

function createFakeSemesterRepository() {
  const semesters = new Map([
    ['99', {
      semesterId: '99', userId: '1', name: 'Semester dengan data',
      startDate: '2026-01-01', endDate: '2026-06-30', isActive: false,
      current_user_id: null,
      courseCount: 2,
    }],
  ]);
  let nextId = 1;

  function publicSemester({ userId, courseCount, current_user_id, ...semester }) {
    return semester;
  }

  function deactivateOthers(userId, exceptId) {
    for (const semester of semesters.values()) {
      if (semester.userId === userId && semester.semesterId !== exceptId) {
        semester.isActive = false;
        semester.current_user_id = null;
      }
    }
  }

  function assertIntegrity() {
    const activeUsers = new Set();
    for (const semester of semesters.values()) {
      if (semester.isActive) {
        assert.equal(semester.current_user_id, semester.userId);
        assert.equal(activeUsers.has(semester.userId), false);
        activeUsers.add(semester.userId);
      } else {
        assert.equal(semester.current_user_id, null);
      }
    }
  }

  return {
    async listByUser(userId) {
      return [...semesters.values()]
        .filter((semester) => semester.userId === userId)
        .map(publicSemester);
    },
    async findById(semesterId, userId) {
      const semester = semesters.get(semesterId);
      return semester?.userId === userId ? publicSemester(semester) : null;
    },
    async create({ userId, name, startDate, endDate, isActive }) {
      const semesterId = String(nextId++);
      if (isActive) deactivateOthers(userId, semesterId);
      const semester = {
        semesterId, userId, name, startDate, endDate, isActive,
        current_user_id: isActive ? userId : null,
        courseCount: 0,
      };
      semesters.set(semesterId, semester);
      return { semester: publicSemester(semester) };
    },
    async update({ semesterId, userId, name, startDate, endDate, isActive }) {
      const existing = semesters.get(semesterId);
      if (existing?.userId !== userId) return { semester: null };
      if (isActive) deactivateOthers(userId, semesterId);
      Object.assign(existing, {
        name, startDate, endDate, isActive,
        current_user_id: isActive ? userId : null,
      });
      return { semester: publicSemester(existing) };
    },
    async activate(semesterId, userId) {
      const existing = semesters.get(semesterId);
      if (existing?.userId !== userId) return { semester: null };
      deactivateOthers(userId, semesterId);
      existing.isActive = true;
      existing.current_user_id = userId;
      return { semester: publicSemester(existing) };
    },
    async remove(semesterId, userId) {
      const existing = semesters.get(semesterId);
      if (existing?.userId !== userId) return { found: false };
      if (existing.courseCount > 0) return { found: true, hasAcademicData: true };
      semesters.delete(semesterId);
      return { found: true, removed: true, hasAcademicData: false };
    },
    assertIntegrity,
  };
}

async function startServer() {
  const authService = {
    async authenticate(token) {
      if (token === 'user-1') return { user: { userId: '1', fullName: 'Ayu' }, sessionId: 'session-1' };
      if (token === 'user-2') return { user: { userId: '2', fullName: 'Bima' }, sessionId: 'session-2' };
      const error = new Error('Sesi tidak valid.');
      error.status = 401;
      throw error;
    },
  };
  const semesterRepository = createFakeSemesterRepository();
  const semesterService = createSemesterService(semesterRepository);
  const server = createApp({ authService, semesterService }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}/api/v1`,
    assertSemesterIntegrity: semesterRepository.assertIntegrity,
    close: () => new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve());
      server.closeAllConnections();
    }),
  };
}

function request(method, token, body) {
  return {
    method,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  };
}

test('semester CRUD, activation exclusivity, ownership, and academic-data deletion guard', async (t) => {
  const server = await startServer();
  t.after(server.close);
  const api = `${server.baseUrl}/semesters`;

  const unauthenticated = await fetch(api);
  assert.equal(unauthenticated.status, 401);

  const invalidDates = await fetch(api, request('POST', 'user-1', {
    name: 'Semester tidak valid', startDate: '2026-06-30', endDate: '2026-01-01', isActive: false,
  }));
  assert.equal(invalidDates.status, 422);
  assert.ok((await invalidDates.json()).error.fields.endDate);

  const createFirst = await fetch(api, request('POST', 'user-1', {
    name: 'Semester Ganjil 2026', startDate: '2026-08-01', endDate: '2026-12-20', isActive: true,
  }));
  assert.equal(createFirst.status, 201);
  const first = (await createFirst.json()).data.semester;
  assert.equal(first.isActive, true);
  server.assertSemesterIntegrity();

  const createSecond = await fetch(api, request('POST', 'user-1', {
    name: 'Semester Genap 2027', startDate: '2027-01-10', endDate: '2027-06-30', isActive: false,
  }));
  assert.equal(createSecond.status, 201);
  const second = (await createSecond.json()).data.semester;
  server.assertSemesterIntegrity();

  const list = await fetch(api, request('GET', 'user-1'));
  assert.equal(list.status, 200);
  const listData = (await list.json()).data.semesters;
  assert.equal(listData.length, 3);
  assert.equal(listData.filter((semester) => semester.isActive).length, 1);

  const detail = await fetch(`${api}/${second.semesterId}`, request('GET', 'user-1'));
  assert.equal(detail.status, 200);
  assert.equal((await detail.json()).data.semester.name, 'Semester Genap 2027');

  const update = await fetch(`${api}/${second.semesterId}`, request('PUT', 'user-1', {
    name: 'Semester Genap 2027 Revisi',
    startDate: '2027-01-15',
    endDate: '2027-07-01',
    isActive: true,
  }));
  assert.equal(update.status, 200);
  const activatedByUpdate = (await update.json()).data.semester;
  assert.equal(activatedByUpdate.startDate, '2027-01-15');
  assert.equal(activatedByUpdate.isActive, true);
  server.assertSemesterIntegrity();

  const deactivate = await fetch(`${api}/${second.semesterId}`, request('PUT', 'user-1', {
    name: 'Semester Genap 2027 Revisi',
    startDate: '2027-01-15',
    endDate: '2027-07-01',
    isActive: false,
  }));
  assert.equal(deactivate.status, 200);
  assert.equal((await deactivate.json()).data.semester.isActive, false);
  server.assertSemesterIntegrity();

  const activate = await fetch(`${api}/${second.semesterId}/activate`, request('PATCH', 'user-1'));
  assert.equal(activate.status, 200);
  assert.equal((await activate.json()).data.semester.isActive, true);
  server.assertSemesterIntegrity();
  const afterActivation = await (await fetch(api, request('GET', 'user-1'))).json();
  assert.equal(afterActivation.data.semesters.filter((semester) => semester.isActive).length, 1);

  const foreignRead = await fetch(`${api}/${second.semesterId}`, request('GET', 'user-2'));
  assert.equal(foreignRead.status, 404);
  const foreignList = await fetch(api, request('GET', 'user-2'));
  assert.equal((await foreignList.json()).data.semesters.length, 0);
  const foreignUpdate = await fetch(`${api}/${second.semesterId}`, request('PUT', 'user-2', {
    name: 'Percobaan pengguna lain', startDate: '2027-01-15', endDate: '2027-07-01', isActive: true,
  }));
  assert.equal(foreignUpdate.status, 404);
  const foreignDelete = await fetch(`${api}/${second.semesterId}`, request('DELETE', 'user-2'));
  assert.equal(foreignDelete.status, 404);

  const unsafeDelete = await fetch(`${api}/99`, request('DELETE', 'user-1'));
  assert.equal(unsafeDelete.status, 409);

  const safeDelete = await fetch(`${api}/${first.semesterId}`, request('DELETE', 'user-1'));
  assert.equal(safeDelete.status, 200);
  const deletedRead = await fetch(`${api}/${first.semesterId}`, request('GET', 'user-1'));
  assert.equal(deletedRead.status, 404);
});
