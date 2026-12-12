import { z } from 'zod';

const id = z.string().regex(/^[1-9]\d{0,19}$/, 'ID tidak valid.')
  .refine((value) => BigInt(value) <= 18446744073709551615n, 'ID tidak valid.');
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Waktu harus menggunakan format HH:MM.');
const scheduleFields = {
  courseId: id,
  dayOfWeek: z.number().int().min(1).max(7),
  startsAt: time,
  endsAt: time,
  classroom: z.string().trim().max(120, 'Ruang kelas maksimal 120 karakter.')
    .nullable().optional().transform((value) => value || null),
};
const validRange = (value) => value.endsAt > value.startsAt;
const rangeMessage = { message: 'Waktu selesai harus setelah waktu mulai.', path: ['endsAt'] };

export const createScheduleSchema = z.object(scheduleFields).strict().refine(validRange, rangeMessage);
export const updateScheduleSchema = z.object(scheduleFields).strict().refine(validRange, rangeMessage);
export const scheduleIdSchema = z.object({ id });
