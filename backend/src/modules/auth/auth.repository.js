import { pool } from '../../config/database.js';

export const authRepository = {
  async createUserWithSession({ fullName, email, passwordHash, sessionId, expiresAt }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute(
        'INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)',
        [fullName, email, passwordHash],
      );
      const userId = String(result.insertId);
      await connection.execute(
        'INSERT INTO auth_sessions (session_id, user_id, expires_at) VALUES (?, ?, ?)',
        [sessionId, userId, expiresAt],
      );
      await connection.commit();
      return { userId, fullName, email };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async findUserByEmail(email) {
    const [rows] = await pool.execute(
      `SELECT user_id AS userId, full_name AS fullName, email,
              password_hash AS passwordHash, is_active AS isActive
         FROM users
        WHERE email = ?
        LIMIT 1`,
      [email],
    );
    if (!rows[0]) return null;
    return { ...rows[0], userId: String(rows[0].userId), isActive: Boolean(rows[0].isActive) };
  },

  async createSession({ sessionId, userId, expiresAt }) {
    await pool.execute(
      'INSERT INTO auth_sessions (session_id, user_id, expires_at) VALUES (?, ?, ?)',
      [sessionId, userId, expiresAt],
    );
  },

  async findActiveSession(sessionId, userId) {
    const [rows] = await pool.execute(
      `SELECT u.user_id AS userId, u.full_name AS fullName, u.email
         FROM auth_sessions s
         JOIN users u ON u.user_id = s.user_id
        WHERE s.session_id = ?
          AND s.user_id = ?
          AND s.revoked_at IS NULL
          AND s.expires_at > UTC_TIMESTAMP(3)
          AND u.is_active = 1
        LIMIT 1`,
      [sessionId, userId],
    );
    if (!rows[0]) return null;
    return { ...rows[0], userId: String(rows[0].userId) };
  },

  async revokeSession(sessionId, userId) {
    await pool.execute(
      `UPDATE auth_sessions
          SET revoked_at = UTC_TIMESTAMP(3)
        WHERE session_id = ? AND user_id = ? AND revoked_at IS NULL`,
      [sessionId, userId],
    );
  },
};
