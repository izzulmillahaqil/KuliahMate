import { Router } from 'express';
import { createAuthenticate } from '../../middleware/authenticate.js';
import { validate, validateParams } from '../../middleware/validate.js';
import { createScheduleSchema, scheduleIdSchema, updateScheduleSchema } from './schedule.schemas.js';

export function createScheduleRouter(scheduleService, authService) {
  const router = Router();
  router.use(createAuthenticate(authService));
  router.get('/', async (req, res) => {
    const schedules = await scheduleService.list(req.user.userId);
    res.json({ success: true, data: { schedules } });
  });
  router.post('/', validate(createScheduleSchema), async (req, res) => {
    const schedule = await scheduleService.create(req.validatedBody, req.user.userId);
    res.status(201).json({ success: true, data: { schedule } });
  });
  router.get('/:id', validateParams(scheduleIdSchema), async (req, res) => {
    const schedule = await scheduleService.get(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { schedule } });
  });
  router.put('/:id', validateParams(scheduleIdSchema), validate(updateScheduleSchema), async (req, res) => {
    const schedule = await scheduleService.update(req.validatedParams.id, req.validatedBody, req.user.userId);
    res.json({ success: true, data: { schedule } });
  });
  router.delete('/:id', validateParams(scheduleIdSchema), async (req, res) => {
    await scheduleService.remove(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { message: 'Jadwal kuliah berhasil dihapus.' } });
  });
  return router;
}
