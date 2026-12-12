import { pool } from '../../config/database.js';

const COURSE_COLUMNS = `c.course_id AS courseId,
  c.course_code AS courseCode,
  c.name,
  c.lecturer_name AS lecturerName,
  c.credits,
  c.color,
  c.semester_id AS semesterId,
  s.name AS semesterName,
  c.created_at AS createdAt,
  c.updated_at AS updatedAt`;

function toCourse(row) {
  if (!row) return null;
  return {
    ...row,
    courseId: String(row.courseId),
    semesterId: String(row.semesterId),
    credits: Number(row.credits),
  };
}

export const courseRepository = {
  async listByUser(userId) {
    const [rows] = await pool.execute(
      `SELECT ${COURSE_COLUMNS}
         FROM courses c
         JOIN semesters s
           ON s.semester_id = c.semester_id AND s.user_id = c.user_id
        WHERE c.user_id = ?
        ORDER BY s.is_current DESC, s.starts_on DESC, c.name ASC`,
      [userId],
    );
    return rows.map(toCourse);
  },

  async findById(courseId, userId) {
    const [rows] = await pool.execute(
      `SELECT ${COURSE_COLUMNS}
         FROM courses c
         JOIN semesters s
           ON s.semester_id = c.semester_id AND s.user_id = c.user_id
        WHERE c.course_id = ? AND c.user_id = ?
        LIMIT 1`,
      [courseId, userId],
    );
    return toCourse(rows[0]);
  },

  async create({ userId, semesterId, courseCode, name, lecturerName, credits, color }) {
    const [result] = await pool.execute(
      `INSERT INTO courses (user_id, semester_id, course_code, name, lecturer_name, credits, color)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [userId, semesterId, courseCode, name, lecturerName, credits, color],
    );
    return this.findById(result.insertId, userId);
  },

  async update({ courseId, userId, semesterId, courseCode, name, lecturerName, credits, color }) {
    const [result] = await pool.execute(
      `UPDATE courses
          SET semester_id = ?, course_code = ?, name = ?, lecturer_name = ?, credits = ?, color = ?
        WHERE course_id = ? AND user_id = ?`,
      [semesterId, courseCode, name, lecturerName, credits, color, courseId, userId],
    );
    // MySQL reports affectedRows=0 both when the row is missing and when the
    // submitted values are unchanged; ownership is resolved by the scoped read.
    return this.findById(courseId, userId);
  },

  async remove(courseId, userId) {
    const [result] = await pool.execute(
      'DELETE FROM courses WHERE course_id = ? AND user_id = ?',
      [courseId, userId],
    );
    return result.affectedRows > 0;
  },
};
