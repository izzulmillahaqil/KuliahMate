import { pool } from '../../config/database.js';

const COLUMNS = `n.note_id AS noteId, n.course_id AS courseId, n.title, n.content,
  n.created_at AS createdAt, n.updated_at AS updatedAt,
  c.name AS courseName, c.course_code AS courseCode, c.color AS courseColor`;

function asIso(value) { return value instanceof Date ? value.toISOString() : value; }
function toNote(row) {
  if (!row) return null;
  return {
    ...row,
    noteId: String(row.noteId),
    courseId: row.courseId === null ? null : String(row.courseId),
    createdAt: asIso(row.createdAt),
    updatedAt: asIso(row.updatedAt),
  };
}

async function verifyCourse(courseId, userId) {
  if (!courseId) return;
  const [rows] = await pool.execute('SELECT course_id FROM courses WHERE course_id = ? AND user_id = ? LIMIT 1', [courseId, userId]);
  if (!rows.length) { const error = new Error('Mata kuliah tidak ditemukan atau bukan milik Anda.'); error.status = 404; throw error; }
}

export const noteRepository = {
  async listByUser(userId, filters) {
    const conditions = ['n.user_id = ?']; const values = [userId];
    if (filters.q) {
      conditions.push('(LOCATE(?, n.title) > 0 OR LOCATE(?, n.content) > 0)');
      values.push(filters.q, filters.q);
    }
    if (filters.courseId) { conditions.push('n.course_id = ?'); values.push(filters.courseId); }
    if (filters.unassigned === 'true') conditions.push('n.course_id IS NULL');
    const [rows] = await pool.execute(
      `SELECT ${COLUMNS} FROM notes n
         LEFT JOIN courses c ON c.course_id = n.course_id AND c.user_id = n.user_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY n.updated_at DESC, n.created_at DESC`, values,
    );
    return rows.map(toNote);
  },
  async findById(noteId, userId) {
    const [rows] = await pool.execute(
      `SELECT ${COLUMNS} FROM notes n
         LEFT JOIN courses c ON c.course_id = n.course_id AND c.user_id = n.user_id
        WHERE n.note_id = ? AND n.user_id = ? LIMIT 1`, [noteId, userId],
    );
    return toNote(rows[0]);
  },
  async create(values) {
    await verifyCourse(values.courseId, values.userId);
    const [result] = await pool.execute(
      'INSERT INTO notes (user_id, course_id, title, content) VALUES (?, ?, ?, ?)',
      [values.userId, values.courseId, values.title, values.content],
    );
    return this.findById(result.insertId, values.userId);
  },
  async update(values) {
    if (!await this.findById(values.noteId, values.userId)) return null;
    await verifyCourse(values.courseId, values.userId);
    await pool.execute(
      'UPDATE notes SET course_id = ?, title = ?, content = ? WHERE note_id = ? AND user_id = ?',
      [values.courseId, values.title, values.content, values.noteId, values.userId],
    );
    return this.findById(values.noteId, values.userId);
  },
  async remove(noteId, userId) {
    const [result] = await pool.execute('DELETE FROM notes WHERE note_id = ? AND user_id = ?', [noteId, userId]);
    return result.affectedRows > 0;
  },
};
