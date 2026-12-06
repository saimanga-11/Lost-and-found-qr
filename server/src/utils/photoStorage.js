import { unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const uploadsDir = fileURLToPath(new URL('../../uploads/', import.meta.url));

export function photoUrl(file) {
  return file ? `/uploads/${file.filename}` : '';
}

export async function deletePhoto(url) {
  if (!url || !url.startsWith('/uploads/')) return;
  const filename = url.slice('/uploads/'.length);
  if (!filename || path.basename(filename) !== filename) return;
  try {
    await unlink(path.join(uploadsDir, filename));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}
