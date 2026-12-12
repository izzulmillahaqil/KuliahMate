import { pool } from '../../config/database.js';

const COLUMNS = `t.task_id AS taskId, t.course_id AS courseId, t.title, t.description,
  t.task_type AS taskType, t.due_at AS dueAt, t.priority, t.status,
  t.completed_at AS completedAt, c.name AS courseName, c.course_code AS courseCode,
  c.color AS courseColor, t.created_at AS createdAt, t.updated_at AS updatedAt`;

function toTask(row) {
  if (!row) return null;
  return {
    ...row,
    taskId: String(row.taskId),
    courseId: row.courseId === null ? null : String(row.courseId),
    dueAt: row.dueAt instanceof Date ? row.dueAt.toISOString() : row.dueAt,
    completedAt: row.completedAt instanceof Date ? row.completedAt.toISOString() : row.completedAt,
  };
}

export const taskRepository = {
  async listByUser(userId, filters) {
    const conditions = ['t.user_id = ?']; const values = [userId];
    if (filters.status) { conditions.push('t.status = ?'); values.push(filters.status); }
    if (filters.taskType) { conditions.push('t.task_type = ?'); values.push(filters.taskType); }
    if (filters.priority) { conditions.push('t.priority = ?'); values.push(filters.priority); }
    if (filters.courseId) { conditions.push('t.course_id = ?'); values.push(filters.courseId); }
    const [rows] = await pool.execute(
      `SELECT ${COLUMNS} FROM tasks t
         LEFT JOIN courses c ON c.course_id = t.course_id AND c.user_id = t.user_id
        WHERE ${conditions.join(' AND ')}
        ORDER BY t.due_at IS NULL, t.due_at ASC, t.created_at DESC`, values,
    );
    return rows.map(toTask);
  },
  async findById(taskId, userId) {
    const [rows] = await pool.execute(
      `SELECT ${COLUMNS} FROM tasks t
         LEFT JOIN courses c ON c.course_id = t.course_id AND c.user_id = t.user_id
        WHERE t.task_id = ? AND t.user_id = ? LIMIT 1`, [taskId, userId],
    );
    return toTask(rows[0]);
  },
  async create(values) {
    if (values.courseId) {
      const [courses] = await pool.execute('SELECT course_id FROM courses WHERE course_id = ? AND user_id = ? LIMIT 1', [values.courseId, values.userId]);
      if (!courses.length) { const error = new Error('Mata kuliah tidak ditemukan atau bukan milik Anda.'); error.status = 404; throw error; }
    }
    const completedAt = values.status === 'selesai' ? new Date() : null;
    const [result] = await pool.execute(
      `INSERT INTO tasks (user_id, course_id, title, description, task_type, due_at, priority, status, completed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [values.userId, values.courseId, values.title, values.description, values.taskType, values.dueAt, values.priority, values.status, completedAt],
    );
    return this.findById(result.insertId, values.userId);
  },
  async update(values) {
    if (!await this.findById(values.taskId, values.userId)) return null;
    if (values.courseId) {
      const [courses] = await pool.execute('SELECT course_id FROM courses WHERE course_id = ? AND user_id = ? LIMIT 1', [values.courseId, values.userId]);
      if (!courses.length) { const error = new Error('Mata kuliah tidak ditemukan atau bukan milik Anda.'); error.status = 404; throw error; }
    }
    await pool.execute(
      `UPDATE tasks SET course_id = ?, title = ?, description = ?, task_type = ?, due_at = ?, priority = ?
        WHERE task_id = ? AND user_id = ?`,
      [values.courseId, values.title, values.description, values.taskType, values.dueAt, values.priority, values.taskId, values.userId],
    );
    return this.findById(values.taskId, values.userId);
  },
  async updateStatus(taskId, status, userId) {
    const completedAt = status === 'selesai' ? new Date() : null;
    const [result] = await pool.execute(
      'UPDATE tasks SET status = ?, completed_at = ? WHERE task_id = ? AND user_id = ?',
      [status, completedAt, taskId, userId],
    );
    if (!result.affectedRows) return this.findById(taskId, userId);
    return this.findById(taskId, userId);
  },
  async remove(taskId, userId) {
    const [result] = await pool.execute('DELETE FROM tasks WHERE task_id = ? AND user_id = ?', [taskId, userId]);
    return result.affectedRows > 0;
  },
};
