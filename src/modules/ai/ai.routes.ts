import { Router } from 'express';
import { AIController } from './ai.controller';
import { requireAuth } from '../../shared/middlewares/auth.middleware';
import { aiLimiter } from '../../shared/middlewares/rateLimiter';

const router = Router();

// Notice we added 'requireAuth' in the middle!
router.post('/generate', requireAuth,aiLimiter, AIController.generate);

export default router;