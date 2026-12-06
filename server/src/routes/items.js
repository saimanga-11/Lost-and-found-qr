import express from 'express';
import { z } from 'zod';
import { createItem, deleteItem, findItem, getItem, getItemQr, listItems, updateItem } from '../controllers/items.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadPhoto } from '../middleware/upload.js';
import { deletePhoto, photoUrl } from '../utils/photoStorage.js';

const fields = {
  name: z.string().trim().min(1).max(100),
  type: z.enum(['bag', 'laptop', 'phone', 'wallet', 'keys', 'bike', 'other']),
  description: z.string().trim().max(2000),
  rewardNote: z.string().trim().max(500),
  status: z.enum(['active', 'lost', 'recovered']),
};
const createSchema = z.object({ ...fields, description: fields.description.optional(), rewardNote: fields.rewardNote.optional(), status: fields.status.optional() }).strict();
const updateSchema = z.object(fields).partial().strict();

function validateItem(schema) {
  return async (request, response, next) => {
    const result = schema.safeParse(request.body);
    if (!result.success) {
      await deletePhoto(photoUrl(request.file));
      return response.status(400).json({
        message: 'Invalid request body',
        errors: result.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
      });
    }
    request.body = result.data;
    return next();
  };
}

const router = express.Router();
router.use(requireAuth);
router.post('/', uploadPhoto, validateItem(createSchema), createItem);
router.get('/', listItems);
router.get('/:id/qr', findItem, getItemQr);
router.get('/:id', findItem, getItem);
router.patch('/:id', findItem, uploadPhoto, validateItem(updateSchema), updateItem);
router.delete('/:id', findItem, deleteItem);

export default router;
