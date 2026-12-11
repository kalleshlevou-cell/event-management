import { Router } from 'express';
import { body } from 'express-validator';
import { rateLimit } from '../middleware/rateLimit';
import { register, login } from '../controllers/authController';

const router = Router();

// Brute-force guard on credential endpoints
const authLimiter = rateLimit(20);

router.post(
  '/register',
  authLimiter,
  [
    body('name').notEmpty().withMessage('Name is required').isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
    body('email').isEmail().withMessage('A valid email is required'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  ],
  register
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('A valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  login
);

export default router;
