import { semesterRepository } from './semester.repository.js';

export class SemesterError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function raiseIfDuplicate(error) {
  if (error.code === 'ER_DUP_ENTRY') {
    throw new SemesterError(409, 'Hanya satu semester yang dapat aktif untuk setiap pengguna.');
  }
  throw error;
}

export function createSemesterService(repository = semesterRepository) {
  return {
    list(userId) {
      return repository.listByUser(userId);
    },

    async get(semesterId, userId) {
      const semester = await repository.findById(semesterId, userId);
      if (!semester) throw new SemesterError(404, 'Semester tidak ditemukan.');
      return semester;
    },

    async create(data, userId) {
      try {
        const result = await repository.create({ ...data, userId });
        if (result.userNotFound) throw new SemesterError(404, 'Akun tidak ditemukan.');
        return result.semester;
      } catch (error) {
        raiseIfDuplicate(error);
      }
    },

    async update(semesterId, data, userId) {
      try {
        const result = await repository.update({ ...data, semesterId, userId });
        if (result.userNotFound) throw new SemesterError(404, 'Akun tidak ditemukan.');
        if (!result.semester) throw new SemesterError(404, 'Semester tidak ditemukan.');
        return result.semester;
      } catch (error) {
        raiseIfDuplicate(error);
      }
    },

    async activate(semesterId, userId) {
      try {
        const result = await repository.activate(semesterId, userId);
        if (result.userNotFound) throw new SemesterError(404, 'Akun tidak ditemukan.');
        if (!result.semester) throw new SemesterError(404, 'Semester tidak ditemukan.');
        return result.semester;
      } catch (error) {
        raiseIfDuplicate(error);
      }
    },

    async remove(semesterId, userId) {
      const result = await repository.remove(semesterId, userId);
      if (result.userNotFound || !result.found) throw new SemesterError(404, 'Semester tidak ditemukan.');
      if (result.hasAcademicData) {
        throw new SemesterError(409, 'Semester ini masih memiliki mata kuliah. Hapus atau pindahkan data akademik terlebih dahulu.');
      }
    },
  };
}
