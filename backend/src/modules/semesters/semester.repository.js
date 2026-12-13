import { pool } from '../../config/database.js';

const SEMESTER_COLUMNS = `semester_id AS semesterId,
  name,
  DATE_FORMAT(starts_on, '%Y-%m-%d') AS startDate,
  DATE_FORMAT(ends_on, '%Y-%m-%d') AS endDate,
  is_current AS isActive,
  created_at AS createdAt,
  updated_at AS updatedAt`;

function toSemester(row) {
  if (!row) return null;
  return { ...row, semesterId: String(row.semesterId), isActive: Boolean(row.isActive) };
}

async function lockUser(connection, userId) {
  const [rows] = await connection.execute(
    'SELECT user_id FROM users WHERE user_id = ? FOR UPDATE',
    [userId],
  );
  return rows.length > 0;
}

async function findById(connection, semesterId, userId) {
  const [rows] = await connection.execute(
    `SELECT ${SEMESTER_COLUMNS}
       FROM semesters
      WHERE semester_id = ? AND user_id = ?
      LIMIT 1`,
    [semesterId, userId],
  );
  return toSemester(rows[0]);
}

async function rollbackQuietly(connection) {
  try {
    await connection.rollback();
  } catch {
    // Preserve the original transaction error.
  }
}

export const semesterRepository = {
  async listByUser(userId) {
    const [rows] = await pool.execute(
      `SELECT ${SEMESTER_COLUMNS}
         FROM semesters
        WHERE user_id = ?
        ORDER BY is_current DESC, starts_on DESC, semester_id DESC`,
      [userId],
    );
    return rows.map(toSemester);
  },

  async findById(semesterId, userId) {
    return findById(pool, semesterId, userId);
  },

  async create({ userId, name, startDate, endDate, isActive }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      if (!(await lockUser(connection, userId))) {
        await connection.rollback();
        return { userNotFound: true };
      }

      if (isActive) {
        await connection.execute(
          `UPDATE semesters
              SET is_current = 0, current_user_id = NULL
            WHERE user_id = ? AND is_current = 1`,
          [userId],
        );
      }
      const [result] = await connection.execute(
        `INSERT INTO semesters
           (user_id, name, starts_on, ends_on, is_current, current_user_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [userId, name, startDate, endDate, isActive ? 1 : 0, isActive ? userId : null],
      );
      const semester = await findById(connection, result.insertId, userId);
      await connection.commit();
      return { semester };
    } catch (error) {
      await rollbackQuietly(connection);
      throw error;
    } finally {
      connection.release();
    }
  },

  async update({ semesterId, userId, name, startDate, endDate, isActive }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      if (!(await lockUser(connection, userId))) {
        await connection.rollback();
        return { userNotFound: true };
      }
      const existing = await findById(connection, semesterId, userId);
      if (!existing) {
        await connection.rollback();
        return { semester: null };
      }

      if (isActive) {
        await connection.execute(
          `UPDATE semesters
              SET is_current = 0, current_user_id = NULL
            WHERE user_id = ? AND is_current = 1 AND semester_id <> ?`,
          [userId, semesterId],
        );
      }
      await connection.execute(
        `UPDATE semesters
            SET name = ?, starts_on = ?, ends_on = ?, is_current = ?, current_user_id = ?
          WHERE semester_id = ? AND user_id = ?`,
        [name, startDate, endDate, isActive ? 1 : 0, isActive ? userId : null, semesterId, userId],
      );
      const semester = await findById(connection, semesterId, userId);
      await connection.commit();
      return { semester };
    } catch (error) {
      await rollbackQuietly(connection);
      throw error;
    } finally {
      connection.release();
    }
  },

  async activate(semesterId, userId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      if (!(await lockUser(connection, userId))) {
        await connection.rollback();
        return { userNotFound: true };
      }
      const existing = await findById(connection, semesterId, userId);
      if (!existing) {
        await connection.rollback();
        return { semester: null };
      }

      await connection.execute(
        `UPDATE semesters
            SET is_current = 0, current_user_id = NULL
          WHERE user_id = ? AND is_current = 1 AND semester_id <> ?`,
        [userId, semesterId],
      );
      await connection.execute(
        `UPDATE semesters
            SET is_current = 1, current_user_id = ?
          WHERE semester_id = ? AND user_id = ?`,
        [userId, semesterId, userId],
      );
      const semester = await findById(connection, semesterId, userId);
      await connection.commit();
      return { semester };
    } catch (error) {
      await rollbackQuietly(connection);
      throw error;
    } finally {
      connection.release();
    }
  },

  async remove(semesterId, userId) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      if (!(await lockUser(connection, userId))) {
        await connection.rollback();
        return { userNotFound: true };
      }
      const existing = await findById(connection, semesterId, userId);
      if (!existing) {
        await connection.rollback();
        return { found: false };
      }

      const [rows] = await connection.execute(
        'SELECT COUNT(*) AS courseCount FROM courses WHERE semester_id = ? AND user_id = ?',
        [semesterId, userId],
      );
      if (Number(rows[0].courseCount) > 0) {
        await connection.rollback();
        return { found: true, removed: false, hasAcademicData: true };
      }

      await connection.execute(
        'DELETE FROM semesters WHERE semester_id = ? AND user_id = ?',
        [semesterId, userId],
      );
      await connection.commit();
      return { found: true, removed: true, hasAcademicData: false };
    } catch (error) {
      await rollbackQuietly(connection);
      throw error;
    } finally {
      connection.release();
    }
  },
};
