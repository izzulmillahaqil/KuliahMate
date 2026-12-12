import { z } from 'zod';

const idSchema = z.string()
  .regex(/^[1-9]\d{0,19}$/, 'ID tidak valid.')
  .refine((value) => BigInt(value) <= 18446744073709551615n, 'ID tidak valid.');

const courseFields = {
  courseCode: z.string().trim().max(32, 'Kode mata kuliah maksimal 32 karakter.')
    .transform((value) => value.toUpperCase())
    .nullable()
    .optional()
    .transform((value) => value || null),
  name: z.string().trim().min(1, 'Nama mata kuliah wajib diisi.').max(160, 'Nama mata kuliah maksimal 160 karakter.'),
  lecturerName: z.string().trim().max(120, 'Nama dosen maksimal 120 karakter.')
    .nullable()
    .optional()
    .transform((value) => value || null),
  credits: z.number().int('SKS harus berupa bilangan bulat.').min(1, 'SKS minimal 1.').max(30, 'SKS maksimal 30.'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Warna harus berupa kode HEX, misalnya #3478F6.'),
  semesterId: idSchema,
};

export const createCourseSchema = z.object(courseFields).strict();
export const updateCourseSchema = z.object(courseFields).strict();
export const courseIdSchema = z.object({ id: idSchema });
