import { Router } from 'express';
import { MockController } from './mock.controller';
import { ProjectController } from './project.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';
import { logApiTraffic } from '../../shared/middlewares/analytics.middleware';
import { AnalyticsController } from './analytics.controller';

const router = Router();

// 1. SPECIFIC ROUTES (Must come first, and must be protected by Auth)
router.get('/projects', requireAuth, ProjectController.getUserProjects);
router.get('/analytics', requireAuth, AnalyticsController.getGlobalAnalytics);
router.get('/projects/:projectId', requireAuth, ProjectController.getProjectDetails);
router.delete('/projects/:projectId', requireAuth, ProjectController.deleteProject);

// 2. WILDCARD ROUTES (Must come last. These are public so external apps can consume the mock data)
router.get('/:projectId/:routePath', logApiTraffic, MockController.handleGet);
router.post('/:projectId/:routePath', logApiTraffic, MockController.handlePost);

export default router;