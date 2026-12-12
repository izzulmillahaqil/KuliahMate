import { taskRepository } from './task.repository.js';

export class TaskError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function mapError(error) {
  if (error.code === 'ER_NO_REFERENCED_ROW_2') throw new TaskError(404, 'Mata kuliah tidak ditemukan atau bukan milik Anda.');
  throw error;
}

export function createTaskService(repository = taskRepository) {
  return {
    list(userId, filters) { return repository.listByUser(userId, filters); },
    async get(taskId, userId) {
      const task = await repository.findById(taskId, userId);
      if (!task) throw new TaskError(404, 'Tugas atau ujian tidak ditemukan.');
      return task;
    },
    async create(data, userId) {
      try { return await repository.create({ ...data, userId }); } catch (error) { mapError(error); }
    },
    async update(taskId, data, userId) {
      try {
        const task = await repository.update({ ...data, taskId, userId });
        if (!task) throw new TaskError(404, 'Tugas atau ujian tidak ditemukan.');
        return task;
      } catch (error) { mapError(error); }
    },
    async updateStatus(taskId, status, userId) {
      const task = await repository.updateStatus(taskId, status, userId);
      if (!task) throw new TaskError(404, 'Tugas atau ujian tidak ditemukan.');
      return task;
    },
    async remove(taskId, userId) {
      if (!await repository.remove(taskId, userId)) throw new TaskError(404, 'Tugas atau ujian tidak ditemukan.');
    },
  };
}
