import express from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { z } from 'zod';
import { createPublicReport, getPublicTag, validateTagId } from '../controllers/public.js';
import { validateBody } from '../middleware/validate.js';

const reportSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  finderContact: z.string().trim().max(100).optional(),
  location: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).strict().optional(),
  website: z.string().trim().optional(),
}).strict();

const getLimit = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 120, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many requests. Try again later.' },
});
const reportLimit = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 20, standardHeaders: true, legacyHeaders: false,
  message: { message: 'Too many reports. Try again later.' },
});
const tagReportLimit = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false,
  keyGenerator: (request) => `${ipKeyGenerator(request.ip)}:${request.params.tagId}`,
  message: { message: 'Too many reports for this tag. Try again later.' },
});

const router = express.Router();
router.get('/tags/:tagId', (request, response, next) => {
  response.set('Cache-Control', 'no-store');
  next();
}, getLimit, validateTagId, getPublicTag);
router.post('/tags/:tagId/reports', reportLimit, validateTagId, tagReportLimit, validateBody(reportSchema), createPublicReport);

export default router;
