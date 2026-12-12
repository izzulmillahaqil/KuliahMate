import { Router } from 'express';
import { createAuthenticate } from '../../middleware/authenticate.js';

export function createDashboardRouter(dashboardService, authService) {
  const router = Router();
  router.use(createAuthenticate(authService));
  router.get('/summary', async (req, res) => {
    const summary = await dashboardService.summary(req.user.userId);
    res.json({ success: true, data: { summary } });
  });
  router.get('/today', async (req, res) => {
    const today = await dashboardService.today(req.user.userId);
    res.json({ success: true, data: { today } });
  });
  router.get('/upcoming', async (req, res) => {
    const upcoming = await dashboardService.upcoming(req.user.userId);
    res.json({ success: true, data: { upcoming } });
  });
  router.get('/statistics', async (req, res) => {
    const statistics = await dashboardService.statistics(req.user.userId);
    res.json({ success: true, data: { statistics } });
  });
  return router;
}
