import { z } from 'zod';

const id = z.string().regex(/^[1-9]\d{0,19}$/, 'ID tidak valid.')
  .refine((value) => BigInt(value) <= 18446744073709551615n, 'ID tidak valid.');
const taskType = z.enum(['tugas', 'ujian', 'proyek', 'kuis', 'lainnya']);
const priority = z.enum(['rendah', 'sedang', 'tinggi']);
const status = z.enum(['belum', 'dikerjakan', 'selesai']);
const dueAt = z.string().datetime({ offset: true, message: 'Tenggat harus berupa tanggal dan waktu yang valid.' })
  .nullable().optional().transform((value) => value ? new Date(value).toISOString().slice(0, 23).replace('T', ' ') : null);

const taskFields = {
  title: z.string().trim().min(1, 'Judul wajib diisi.').max(180, 'Judul maksimal 180 karakter.'),
  description: z.string().trim().max(20000, 'Deskripsi maksimal 20.000 karakter.')
    .nullable().optional().transform((value) => value || null),
  taskType,
  dueAt,
  priority,
  courseId: id.nullable().optional().transform((value) => value || null),
};

export const createTaskSchema = z.object({ ...taskFields, status: status.default('belum') }).strict();
export const updateTaskSchema = z.object(taskFields).strict();
export const taskStatusSchema = z.object({ status }).strict();
export const taskIdSchema = z.object({ id });
export const taskQuerySchema = z.object({
  status: status.optional(),
  taskType: taskType.optional(),
  priority: priority.optional(),
  courseId: id.optional(),
  sort: z.enum(['deadline']).optional().default('deadline'),
}).strict();
