import express from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { deleteReport, listReports, unreadCount, updateReport, validateReportId } from '../controllers/reports.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';

const statusSchema = z.enum(['new', 'read', 'resolved']);
const querySchema = z.object({
  status: statusSchema.optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).pipe(z.number().int().min(1).max(50)).optional().default(20),
  before: z.string().refine((value) => mongoose.isValidObjectId(value), 'Invalid report id').optional(),
}).strict();
const updateSchema = z.object({ status: statusSchema }).strict();

const router = express.Router();
router.use(requireAuth);
router.get('/', (request, response, next) => {
  const result = querySchema.safeParse(request.query);
  if (!result.success) return response.status(400).json({ message: 'Invalid query parameters' });
  request.validatedQuery = result.data;
  return next();
}, listReports);
router.get('/unread-count', unreadCount);
router.patch('/:id', validateReportId, validateBody(updateSchema), updateReport);
router.delete('/:id', validateReportId, deleteReport);

export default router;
