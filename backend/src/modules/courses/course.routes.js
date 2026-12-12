import { Router } from 'express';
import { createAuthenticate } from '../../middleware/authenticate.js';
import { validate, validateParams } from '../../middleware/validate.js';
import { createCourseSchema, courseIdSchema, updateCourseSchema } from './course.schemas.js';

export function createCourseRouter(courseService, authService) {
  const router = Router();
  router.use(createAuthenticate(authService));

  router.get('/', async (req, res) => {
    const courses = await courseService.list(req.user.userId);
    res.json({ success: true, data: { courses } });
  });

  router.post('/', validate(createCourseSchema), async (req, res) => {
    const course = await courseService.create(req.validatedBody, req.user.userId);
    res.status(201).json({ success: true, data: { course } });
  });

  router.get('/:id', validateParams(courseIdSchema), async (req, res) => {
    const course = await courseService.get(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { course } });
  });

  router.put('/:id', validateParams(courseIdSchema), validate(updateCourseSchema), async (req, res) => {
    const course = await courseService.update(
      req.validatedParams.id,
      req.validatedBody,
      req.user.userId,
    );
    res.json({ success: true, data: { course } });
  });

  router.delete('/:id', validateParams(courseIdSchema), async (req, res) => {
    await courseService.remove(req.validatedParams.id, req.user.userId);
    res.json({
      success: true,
      data: { message: 'Mata kuliah dan data yang terhubung berhasil dihapus.' },
    });
  });

  return router;
}
