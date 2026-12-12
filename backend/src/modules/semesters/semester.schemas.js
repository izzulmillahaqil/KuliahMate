import { z } from 'zod';

const dateSchema = z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Gunakan format tanggal YYYY-MM-DD.')
  .refine((value) => {
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return date.getUTCFullYear() === year
      && date.getUTCMonth() === month - 1
      && date.getUTCDate() === day;
  }, 'Tanggal tidak valid.');

const idSchema = z.string()
  .regex(/^[1-9]\d*$/, 'ID semester tidak valid.')
  .refine((value) => BigInt(value) <= 18446744073709551615n, 'ID semester tidak valid.');

function withDateRange(schema) {
  return schema.superRefine((value, context) => {
    if (value.endDate < value.startDate) {
      context.addIssue({
        code: 'custom',
        path: ['endDate'],
        message: 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
      });
    }
  });
}

const commonFields = {
  name: z.string().trim().min(1, 'Nama semester wajib diisi.').max(80, 'Nama semester maksimal 80 karakter.'),
  startDate: dateSchema,
  endDate: dateSchema,
};

export const createSemesterSchema = withDateRange(z.object({
  ...commonFields,
  isActive: z.boolean().default(false),
}).strict());

export const updateSemesterSchema = withDateRange(z.object({
  ...commonFields,
  isActive: z.boolean(),
}).strict());

export const semesterIdSchema = z.object({ id: idSchema });
