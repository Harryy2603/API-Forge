import { Router } from 'express';
import { MockController } from './mock.controller';
import { ProjectController } from './project.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware'; 

const router = Router();

// 1. SPECIFIC ROUTES (Must come first, and must be protected by Auth)
router.get('/projects', requireAuth, ProjectController.getUserProjects);
router.get('/projects/:projectId', requireAuth, ProjectController.getProjectDetails);
router.delete('/projects/:projectId', requireAuth, ProjectController.deleteProject);

// 2. WILDCARD ROUTES (Must come last. These are public so external apps can consume the mock data)
router.get('/:projectId/:routePath', MockController.handleGet);
router.post('/:projectId/:routePath', MockController.handlePost);

export default router;