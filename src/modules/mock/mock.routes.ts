import { Router } from 'express';
import { MockController } from './mock.controller';

const router = Router();

// Notice the colon ":" - these are dynamic URL parameters
router.get('/:projectId/:routePath', MockController.handleGet);
router.post('/:projectId/:routePath', MockController.handlePost);

export default router;