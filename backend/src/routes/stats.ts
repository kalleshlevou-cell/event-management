import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth';
import { adminStats } from '../controllers/statsController';

const router = Router();

// Aggregated analytics for the admin console
router.get('/stats', authenticate, requireAdmin, adminStats);

export default router;
