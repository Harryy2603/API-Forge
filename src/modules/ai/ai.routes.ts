import { Router } from 'express';
import { AIController } from './ai.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';

const router = Router();

// Notice we added 'requireAuth' in the middle!
router.post('/generate', requireAuth, AIController.generate);

export default router;