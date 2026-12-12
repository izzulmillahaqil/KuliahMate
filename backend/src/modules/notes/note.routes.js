import { Router } from 'express';
import { createAuthenticate } from '../../middleware/authenticate.js';
import { validate, validateParams, validateQuery } from '../../middleware/validate.js';
import { createNoteSchema, noteIdSchema, noteQuerySchema, updateNoteSchema } from './note.schemas.js';

export function createNoteRouter(noteService, authService) {
  const router = Router();
  router.use(createAuthenticate(authService));
  router.get('/', validateQuery(noteQuerySchema), async (req, res) => {
    const notes = await noteService.list(req.user.userId, req.validatedQuery);
    res.json({ success: true, data: { notes } });
  });
  router.post('/', validate(createNoteSchema), async (req, res) => {
    const note = await noteService.create(req.validatedBody, req.user.userId);
    res.status(201).json({ success: true, data: { note } });
  });
  router.get('/:id', validateParams(noteIdSchema), async (req, res) => {
    const note = await noteService.get(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { note } });
  });
  router.put('/:id', validateParams(noteIdSchema), validate(updateNoteSchema), async (req, res) => {
    const note = await noteService.update(req.validatedParams.id, req.validatedBody, req.user.userId);
    res.json({ success: true, data: { note } });
  });
  router.delete('/:id', validateParams(noteIdSchema), async (req, res) => {
    await noteService.remove(req.validatedParams.id, req.user.userId);
    res.json({ success: true, data: { message: 'Catatan berhasil dihapus.' } });
  });
  return router;
}
