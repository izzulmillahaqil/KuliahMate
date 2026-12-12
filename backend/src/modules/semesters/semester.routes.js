import { Router } from 'express';
import { createAuthenticate } from '../../middleware/authenticate.js';
import { validate, validateParams } from '../../middleware/validate.js';
import {
  createSemesterSchema,
  semesterIdSchema,
  updateSemesterSchema,
} from './semester.schemas.js';

export function createSemesterRouter(semesterService, authService) {
  const router = Router();
  router.use(createAuthenticate(authService));

  router.get('/', async (req, res) => {
    const semesters = await semesterService.list(req.user.userId);
    res.json({ success: true, data: { semesters } });
  });

  router.post('/', validate(createSemesterSchema), async (req, res) => {
    const semester = await semesterService.create(req.validatedBody, req.user.userId);
    res.status(201).json({ success: true, data: { semester } });
  });

  router.get('/:id', validateParams(semesterIdSchema), async (req, res) => {
    const semester = await semesterService.get(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { semester } });
  });

  router.put('/:id', validateParams(semesterIdSchema), validate(updateSemesterSchema), async (req, res) => {
    const semester = await semesterService.update(
      req.validatedParams.id,
      req.validatedBody,
      req.user.userId,
    );
    res.json({ success: true, data: { semester } });
  });

  router.delete('/:id', validateParams(semesterIdSchema), async (req, res) => {
    await semesterService.remove(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { message: 'Semester berhasil dihapus.' } });
  });

  router.patch('/:id/activate', validateParams(semesterIdSchema), async (req, res) => {
    const semester = await semesterService.activate(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { semester } });
  });

  return router;
}
