import { noteRepository } from './note.repository.js';

export class NoteError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

function mapError(error) {
  if (error.code === 'ER_NO_REFERENCED_ROW_2') throw new NoteError(404, 'Mata kuliah tidak ditemukan atau bukan milik Anda.');
  throw error;
}

export function createNoteService(repository = noteRepository) {
  return {
    list(userId, filters) { return repository.listByUser(userId, filters); },
    async get(noteId, userId) {
      const note = await repository.findById(noteId, userId);
      if (!note) throw new NoteError(404, 'Catatan tidak ditemukan.');
      return note;
    },
    async create(data, userId) {
      try { return await repository.create({ ...data, userId }); } catch (error) { mapError(error); }
    },
    async update(noteId, data, userId) {
      try {
        const note = await repository.update({ ...data, noteId, userId });
        if (!note) throw new NoteError(404, 'Catatan tidak ditemukan.');
        return note;
      } catch (error) { mapError(error); }
    },
    async remove(noteId, userId) {
      if (!await repository.remove(noteId, userId)) throw new NoteError(404, 'Catatan tidak ditemukan.');
    },
  };
}
