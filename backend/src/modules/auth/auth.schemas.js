import { z } from 'zod';

const passwordSchema = z.string()
  .min(8, 'Kata sandi minimal 8 karakter.')
  .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Kata sandi maksimal 72 byte.');

const emailSchema = z.string()
  .trim()
  .email('Format email tidak valid.')
  .max(254, 'Email maksimal 254 karakter.')
  .transform((value) => value.toLowerCase());

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(120, 'Nama maksimal 120 karakter.'),
  email: emailSchema,
  password: passwordSchema,
}).strict();

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string()
    .min(1, 'Kata sandi wajib diisi.')
    .refine((value) => Buffer.byteLength(value, 'utf8') <= 72, 'Kata sandi maksimal 72 byte.'),
}).strict();
