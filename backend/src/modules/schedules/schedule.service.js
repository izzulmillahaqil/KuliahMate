import { scheduleRepository } from './schedule.repository.js';

export class ScheduleError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function mapDatabaseError(error) {
  if (error.code === 'ER_NO_REFERENCED_ROW_2') throw new ScheduleError(404, 'Mata kuliah tidak ditemukan atau bukan milik Anda.');
  if (error.code === 'ER_DUP_ENTRY') throw new ScheduleError(409, 'Jadwal tersebut sudah terdaftar.');
  throw error;
}

export function createScheduleService(repository = scheduleRepository) {
  return {
    list(userId) { return repository.listByUser(userId); },
    async get(scheduleId, userId) {
      const schedule = await repository.findById(scheduleId, userId);
      if (!schedule) throw new ScheduleError(404, 'Jadwal kuliah tidak ditemukan.');
      return schedule;
    },
    async create(data, userId) {
      try { return await repository.create({ ...data, userId }); }
      catch (error) { mapDatabaseError(error); }
    },
    async update(scheduleId, data, userId) {
      try {
        const schedule = await repository.update({ ...data, scheduleId, userId });
        if (!schedule) throw new ScheduleError(404, 'Jadwal kuliah tidak ditemukan.');
        return schedule;
      } catch (error) { mapDatabaseError(error); }
    },
    async remove(scheduleId, userId) {
      if (!await repository.remove(scheduleId, userId)) throw new ScheduleError(404, 'Jadwal kuliah tidak ditemukan.');
    },
  };
}
