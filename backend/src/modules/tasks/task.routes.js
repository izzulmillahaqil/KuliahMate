import { Router } from 'express';
import { createAuthenticate } from '../../middleware/authenticate.js';
import { validate, validateParams, validateQuery } from '../../middleware/validate.js';
import { createTaskSchema, taskIdSchema, taskQuerySchema, taskStatusSchema, updateTaskSchema } from './task.schemas.js';

export function createTaskRouter(taskService, authService) {
  const router = Router();
  router.use(createAuthenticate(authService));
  router.get('/', validateQuery(taskQuerySchema), async (req, res) => {
    const tasks = await taskService.list(req.user.userId, req.validatedQuery);
    res.json({ success: true, data: { tasks } });
  });
  router.post('/', validate(createTaskSchema), async (req, res) => {
    const task = await taskService.create(req.validatedBody, req.user.userId);
    res.status(201).json({ success: true, data: { task } });
  });
  router.get('/:id', validateParams(taskIdSchema), async (req, res) => {
    const task = await taskService.get(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { task } });
  });
  router.put('/:id', validateParams(taskIdSchema), validate(updateTaskSchema), async (req, res) => {
    const task = await taskService.update(req.validatedParams.id, req.validatedBody, req.user.userId);
    res.json({ success: true, data: { task } });
  });
  router.patch('/:id/status', validateParams(taskIdSchema), validate(taskStatusSchema), async (req, res) => {
    const task = await taskService.updateStatus(req.validatedParams.id, req.validatedBody.status, req.user.userId);
    res.json({ success: true, data: { task } });
  });
  router.delete('/:id', validateParams(taskIdSchema), async (req, res) => {
    await taskService.remove(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { message: 'Tugas atau ujian berhasil dihapus.' } });
  });
  return router;
}
