import mongoose from 'mongoose';
import Item from '../models/Item.js';
import FoundReport from '../models/FoundReport.js';
import { deletePhoto, photoUrl } from '../utils/photoStorage.js';
import { generateQr } from '../utils/qr.js';

export async function findItem(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.id)) {
    return response.status(400).json({ message: 'Invalid item id' });
  }
  const item = await Item.findOne({ _id: request.params.id, ownerId: request.user.id });
  if (!item) return response.status(404).json({ message: 'Item not found' });
  request.item = item;
  return next();
}

export async function createItem(request, response) {
  try {
    const item = await Item.create({ ...request.body, ownerId: request.user.id, photoUrl: photoUrl(request.file) });
    return response.status(201).json({ item });
  } catch (error) {
    await deletePhoto(photoUrl(request.file));
    throw error;
  }
}

export async function listItems(request, response) {
  const items = await Item.find({ ownerId: request.user.id }).sort({ createdAt: -1 });
  const counts = await FoundReport.aggregate([
    { $match: { itemId: { $in: items.map((item) => item._id) }, status: 'new' } },
    { $group: { _id: '$itemId', count: { $sum: 1 } } },
  ]);
  const countsByItem = new Map(counts.map((entry) => [entry._id.toString(), entry.count]));
  return response.json({ items: items.map((item) => ({ ...item.toObject(), newReportCount: countsByItem.get(item.id) || 0 })) });
}

export function getItem(request, response) {
  return response.json({ item: request.item });
}

export async function getItemQr(request, response) {
  const { url, dataUrl } = await generateQr(request.item.tagId);
  return response.json({ url, qr: dataUrl });
}

export async function updateItem(request, response) {
  const oldPhoto = request.item.photoUrl;
  const newPhoto = photoUrl(request.file);
  let item;
  try {
    item = await Item.findOneAndUpdate(
      { _id: request.params.id, ownerId: request.user.id },
      { ...request.body, ...(request.file ? { photoUrl: newPhoto } : {}) },
      { new: true, runValidators: true },
    );
  } catch (error) {
    await deletePhoto(newPhoto);
    throw error;
  }
  if (!item) {
    await deletePhoto(newPhoto);
    return response.status(404).json({ message: 'Item not found' });
  }
  if (request.file) await deletePhoto(oldPhoto);
  return response.json({ item });
}

export async function deleteItem(request, response) {
  const item = await Item.findOneAndDelete({ _id: request.params.id, ownerId: request.user.id });
  if (!item) return response.status(404).json({ message: 'Item not found' });
  await FoundReport.deleteMany({ itemId: item._id });
  await deletePhoto(item.photoUrl);
  return response.json({ message: 'Item deleted' });
}
