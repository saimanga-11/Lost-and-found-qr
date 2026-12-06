import { randomBytes } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { uploadsDir } from '../utils/photoStorage.js';

const types = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
const upload = multer({
  storage: multer.diskStorage({
    destination(request, file, callback) {
      try {
        mkdirSync(uploadsDir, { recursive: true });
        callback(null, uploadsDir);
      } catch (error) {
        callback(error);
      }
    },
    filename(request, file, callback) {
      callback(null, `${randomBytes(16).toString('hex')}${path.extname(file.originalname).toLowerCase()}`);
    },
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter(request, file, callback) {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!types[extension] || types[extension] !== file.mimetype) {
      return callback(new Error('Only JPEG, PNG, and WebP images are allowed'));
    }
    return callback(null, true);
  },
}).single('photo');

export function uploadPhoto(request, response, next) {
  upload(request, response, (error) => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') return response.status(400).json({ message: 'Photo must be 2 MB or smaller' });
    if (error instanceof multer.MulterError || error.message === 'Only JPEG, PNG, and WebP images are allowed') {
      return response.status(400).json({ message: error.message });
    }
    return next(error);
  });
}
