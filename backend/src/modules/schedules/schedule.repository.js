import { pool } from '../../config/database.js';

const COLUMNS = `cs.class_schedule_id AS scheduleId, cs.course_id AS courseId,
  c.name AS courseName, c.course_code AS courseCode, c.color AS courseColor,
  cs.day_of_week AS dayOfWeek, TIME_FORMAT(cs.starts_at, '%H:%i') AS startsAt,
  TIME_FORMAT(cs.ends_at, '%H:%i') AS endsAt, cs.room AS classroom,
  cs.created_at AS createdAt, cs.updated_at AS updatedAt`;

function toSchedule(row) {
  if (!row) return null;
  return { ...row, scheduleId: String(row.scheduleId), courseId: String(row.courseId), dayOfWeek: Number(row.dayOfWeek) };
}

async function find(conn, scheduleId, userId) {
  const [rows] = await conn.execute(
    `SELECT ${COLUMNS} FROM class_schedules cs
       JOIN courses c ON c.course_id = cs.course_id AND c.user_id = cs.user_id
      WHERE cs.class_schedule_id = ? AND cs.user_id = ? LIMIT 1`,
    [scheduleId, userId],
  );
  return toSchedule(rows[0]);
}

async function assertNoOverlap(conn, { userId, dayOfWeek, startsAt, endsAt }, excludeId = null) {
  const [rows] = await conn.execute(
    `SELECT class_schedule_id FROM class_schedules
      WHERE user_id = ? AND day_of_week = ?
        AND starts_at < ? AND ends_at > ?
        AND (? IS NULL OR class_schedule_id <> ?)
      LIMIT 1`,
    [userId, dayOfWeek, endsAt, startsAt, excludeId, excludeId],
  );
  if (rows.length) {
    const error = new Error('Jadwal bertabrakan dengan jadwal lain pada hari dan waktu tersebut.');
    error.status = 409;
    throw error;
  }
}

async function beginUserWrite(userId) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Serialize writes per user so simultaneous requests cannot both pass overlap checks.
    const [owners] = await conn.execute('SELECT user_id FROM users WHERE user_id = ? FOR UPDATE', [userId]);
    if (!owners.length) {
      await conn.rollback();
      const error = new Error('Pengguna tidak ditemukan.'); error.status = 404; throw error;
    }
    return conn;
  } catch (error) {
    try { await conn.rollback(); } catch { /* koneksi/transaction mungkin gagal sebelum dimulai */ }
    conn.release();
    throw error;
  }
}

export const scheduleRepository = {
  async listByUser(userId) {
    const [rows] = await pool.execute(
      `SELECT ${COLUMNS} FROM class_schedules cs
         JOIN courses c ON c.course_id = cs.course_id AND c.user_id = cs.user_id
        WHERE cs.user_id = ? ORDER BY cs.day_of_week, cs.starts_at, c.name`, [userId],
    );
    return rows.map(toSchedule);
  },

  async findById(scheduleId, userId) { return find(pool, scheduleId, userId); },

  async create(values) {
    const conn = await beginUserWrite(values.userId);
    try {
      const [courses] = await conn.execute('SELECT course_id FROM courses WHERE course_id = ? AND user_id = ? LIMIT 1', [values.courseId, values.userId]);
      if (!courses.length) {
        const error = new Error('Mata kuliah tidak ditemukan atau bukan milik Anda.'); error.status = 404; throw error;
      }
      await assertNoOverlap(conn, values);
      const [result] = await conn.execute(
        `INSERT INTO class_schedules (user_id, course_id, day_of_week, starts_at, ends_at, room)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [values.userId, values.courseId, values.dayOfWeek, values.startsAt, values.endsAt, values.classroom],
      );
      const schedule = await find(conn, result.insertId, values.userId);
      await conn.commit();
      return schedule;
    } catch (error) { await conn.rollback(); throw error; }
    finally { conn.release(); }
  },

  async update(values) {
    const conn = await beginUserWrite(values.userId);
    try {
      if (!await find(conn, values.scheduleId, values.userId)) { await conn.rollback(); return null; }
      const [courses] = await conn.execute('SELECT course_id FROM courses WHERE course_id = ? AND user_id = ? LIMIT 1', [values.courseId, values.userId]);
      if (!courses.length) {
        const error = new Error('Mata kuliah tidak ditemukan atau bukan milik Anda.'); error.status = 404; throw error;
      }
      await assertNoOverlap(conn, values, values.scheduleId);
      await conn.execute(
        `UPDATE class_schedules SET course_id = ?, day_of_week = ?, starts_at = ?, ends_at = ?, room = ?
          WHERE class_schedule_id = ? AND user_id = ?`,
        [values.courseId, values.dayOfWeek, values.startsAt, values.endsAt, values.classroom, values.scheduleId, values.userId],
      );
      const schedule = await find(conn, values.scheduleId, values.userId);
      await conn.commit();
      return schedule;
    } catch (error) { await conn.rollback(); throw error; }
    finally { conn.release(); }
  },

  async remove(scheduleId, userId) {
    const [result] = await pool.execute(
      'DELETE FROM class_schedules WHERE class_schedule_id = ? AND user_id = ?', [scheduleId, userId],
    );
    return result.affectedRows > 0;
  },
};
