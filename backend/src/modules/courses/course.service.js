import { courseRepository } from './course.repository.js';

export class CourseError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function mapDatabaseError(error) {
  if (error.code === 'ER_DUP_ENTRY') {
    throw new CourseError(409, 'Kode mata kuliah tersebut sudah digunakan pada semester ini.');
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    throw new CourseError(404, 'Semester tidak ditemukan atau bukan milik Anda.');
  }
  throw error;
}

export function createCourseService(repository = courseRepository) {
  return {
    list(userId) {
      return repository.listByUser(userId);
    },

    async get(courseId, userId) {
      const course = await repository.findById(courseId, userId);
      if (!course) throw new CourseError(404, 'Mata kuliah tidak ditemukan.');
      return course;
    },

    async create(data, userId) {
      try {
        return await repository.create({ ...data, userId });
      } catch (error) {
        mapDatabaseError(error);
      }
    },

    async update(courseId, data, userId) {
      try {
        const course = await repository.update({ ...data, courseId, userId });
        if (!course) throw new CourseError(404, 'Mata kuliah tidak ditemukan.');
        return course;
      } catch (error) {
        mapDatabaseError(error);
      }
    },

    async remove(courseId, userId) {
      const removed = await repository.remove(courseId, userId);
      if (!removed) throw new CourseError(404, 'Mata kuliah tidak ditemukan.');
    },
  };
}
