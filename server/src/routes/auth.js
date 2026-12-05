import express from 'express';
import { getCurrentUser, login, register } from '../controllers/auth.js';
import { requireAuth } from '../middleware/auth.js';
import { authRateLimit } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validate.js';
import { z } from 'zod';

const emailSchema = z.string().trim().email().toLowerCase();
const registerSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: emailSchema,
  password: z.string().min(8),
});
const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1),
});

const router = express.Router();

router.post('/register', authRateLimit, validateBody(registerSchema), register);
router.post('/login', authRateLimit, validateBody(loginSchema), login);
router.get('/me', requireAuth, getCurrentUser);

export default router;