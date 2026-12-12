import { z } from 'zod';

const id = z.string().regex(/^[1-9]\d{0,19}$/, 'ID tidak valid.')
  .refine((value) => BigInt(value) <= 18446744073709551615n, 'ID tidak valid.');
const fields = {
  title: z.string().trim().min(1, 'Judul catatan wajib diisi.').max(180, 'Judul maksimal 180 karakter.'),
  content: z.string().trim().min(1, 'Isi catatan wajib diisi.').max(100000, 'Isi catatan maksimal 100.000 karakter.'),
  courseId: id.nullable().optional().transform((value) => value || null),
};

export const createNoteSchema = z.object(fields).strict();
export const updateNoteSchema = z.object(fields).strict();
export const noteIdSchema = z.object({ id });
export const noteQuerySchema = z.object({
  q: z.string().trim().max(120, 'Pencarian maksimal 120 karakter.').optional().default(''),
  courseId: id.optional(),
  unassigned: z.enum(['true']).optional(),
}).strict().refine((query) => !(query.courseId && query.unassigned), {
  message: 'Pilih satu filter mata kuliah.', path: ['courseId'],
});
