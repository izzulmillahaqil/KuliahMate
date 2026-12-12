import { pool } from '../../config/database.js';

const DAY_NUMBERS = { Sun: 7, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function validTimezone(candidate) {
  try { new Intl.DateTimeFormat('en', { timeZone: candidate }).format(); return candidate; }
  catch { return 'UTC'; }
}
function dateKey(value, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(value);
  const part = (name) => parts.find((item) => item.type === name)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}
function dayName(dateKeyValue) {
  const [year, month, day] = dateKeyValue.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
}
async function userTimezone(userId) {
  const [rows] = await pool.execute('SELECT timezone FROM users WHERE user_id = ? LIMIT 1', [userId]);
  if (!rows.length) { const error = new Error('Pengguna tidak ditemukan.'); error.status = 404; throw error; }
  return validTimezone(rows[0].timezone || 'Asia/Jakarta');
}
function asIso(value) { return value instanceof Date ? value.toISOString() : value; }
function asCount(value) { return Number(value || 0); }

export const dashboardRepository = {
  async summary(userId) {
    const [rows] = await pool.execute(
      `SELECT u.full_name AS fullName,
        (SELECT s.name FROM semesters s WHERE s.user_id = u.user_id AND s.is_current = 1 LIMIT 1) AS activeSemester,
        (SELECT COUNT(*) FROM courses c WHERE c.user_id = u.user_id) AS totalCourses,
        (SELECT COUNT(*) FROM tasks t WHERE t.user_id = u.user_id) AS totalTasks,
        (SELECT COUNT(*) FROM tasks t WHERE t.user_id = u.user_id AND t.status = 'selesai') AS completedTasks,
        (SELECT COUNT(*) FROM tasks t WHERE t.user_id = u.user_id AND t.status <> 'selesai') AS pendingTasks,
        (SELECT COUNT(*) FROM tasks t WHERE t.user_id = u.user_id AND t.status <> 'selesai'
          AND t.due_at IS NOT NULL AND t.due_at < UTC_TIMESTAMP(3)) AS overdueTasks
       FROM users u WHERE u.user_id = ? LIMIT 1`, [userId],
    );
    if (!rows.length) { const error = new Error('Pengguna tidak ditemukan.'); error.status = 404; throw error; }
    const row = rows[0];
    return {
      fullName: row.fullName,
      activeSemester: row.activeSemester,
      totalCourses: asCount(row.totalCourses),
      totalTasks: asCount(row.totalTasks),
      completedTasks: asCount(row.completedTasks),
      pendingTasks: asCount(row.pendingTasks),
      overdueTasks: asCount(row.overdueTasks),
    };
  },

  async today(userId) {
    const timeZone = await userTimezone(userId);
    const now = new Date();
    const today = dateKey(now, timeZone);
    const shortDay = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone }).format(now);
    const dayOfWeek = DAY_NUMBERS[shortDay];
    const [rows] = await pool.execute(
      `SELECT cs.class_schedule_id AS scheduleId, cs.course_id AS courseId,
          c.name AS courseName, c.course_code AS courseCode, c.color AS courseColor,
          cs.day_of_week AS dayOfWeek, TIME_FORMAT(cs.starts_at, '%H:%i') AS startsAt,
          TIME_FORMAT(cs.ends_at, '%H:%i') AS endsAt, cs.room AS classroom
         FROM class_schedules cs JOIN courses c
           ON c.course_id = cs.course_id AND c.user_id = cs.user_id
        WHERE cs.user_id = ? AND cs.day_of_week = ?
          AND (cs.valid_from IS NULL OR cs.valid_from <= ?)
          AND (cs.valid_until IS NULL OR cs.valid_until >= ?)
        ORDER BY cs.starts_at`, [userId, dayOfWeek, today, today],
    );
    return {
      date: today,
      dayName: new Intl.DateTimeFormat('id-ID', { weekday: 'long', timeZone }).format(now),
      schedules: rows.map((row) => ({ ...row, scheduleId: String(row.scheduleId), courseId: String(row.courseId), dayOfWeek: Number(row.dayOfWeek) })),
    };
  },

  async upcoming(userId) {
    const now = new Date();
    const end = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const readUpcoming = async (taskType) => {
      const [rows] = await pool.execute(
      `SELECT t.task_id AS taskId, t.title, t.task_type AS taskType,
          t.due_at AS dueAt, t.priority, t.status, t.course_id AS courseId,
          c.name AS courseName, c.color AS courseColor
         FROM tasks t LEFT JOIN courses c
           ON c.course_id = t.course_id AND c.user_id = t.user_id
        WHERE t.user_id = ? AND t.status <> 'selesai'
          AND t.due_at >= ? AND t.due_at <= ? AND ${taskType === 'ujian' ? "t.task_type = 'ujian'" : "t.task_type <> 'ujian'"}
        ORDER BY t.due_at ASC LIMIT 10`, [userId, now, end],
      );
      return rows.map((row) => ({ ...row, taskId: String(row.taskId), courseId: row.courseId === null ? null : String(row.courseId), dueAt: asIso(row.dueAt) }));
    };
    const [assignments, exams] = await Promise.all([readUpcoming('tugas'), readUpcoming('ujian')]);
    return {
      from: now.toISOString(),
      through: end.toISOString(),
      assignments,
      exams,
    };
  },

  async weeklyActivity(userId) {
    const timeZone = await userTimezone(userId);
    const now = new Date();
    const todayKey = dateKey(now, timeZone);
    const [year, month, day] = todayKey.split('-').map(Number);
    const todayUtc = Date.UTC(year, month - 1, day);
    const days = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(todayUtc - (6 - index) * 86400000);
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
      return { date: key, dayName: dayName(key), sessionCount: 0, studyMinutes: 0 };
    });
    const byDate = new Map(days.map((item) => [item.date, item]));
    const start = new Date(now.getTime() - 8 * 86400000);
    const [rows] = await pool.execute(
      'SELECT started_at AS startedAt, ended_at AS endedAt FROM study_sessions WHERE user_id = ? AND started_at >= ? AND started_at <= ? ORDER BY started_at',
      [userId, start, now],
    );
    for (const row of rows) {
      const key = dateKey(row.startedAt instanceof Date ? row.startedAt : new Date(row.startedAt), timeZone);
      const item = byDate.get(key);
      if (!item) continue;
      item.sessionCount += 1;
      if (row.endedAt) {
        const duration = new Date(row.endedAt).getTime() - new Date(row.startedAt).getTime();
        if (duration > 0) item.studyMinutes += Math.floor(duration / 60000);
      }
    }
    return { timeZone, activity: days };
  },
};
