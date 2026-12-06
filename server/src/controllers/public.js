import Item from '../models/Item.js';
import FoundReport from '../models/FoundReport.js';
import { notifyOwner } from '../utils/notify.js';

const pendingReports = new Map();

export function validateTagId(request, response, next) {
  if (!/^[A-Za-z0-9_-]{21}$/.test(request.params.tagId)) {
    return response.status(404).json({ message: 'Tag not found' });
  }
  return next();
}

export async function getPublicTag(request, response) {
  response.set('Cache-Control', 'no-store');
  const item = await Item.findOne({ tagId: request.params.tagId }).select('name type status photoUrl rewardNote');
  if (!item) return response.status(404).json({ message: 'Tag not found' });
  return response.json({
    name: item.name,
    type: item.type,
    status: item.status,
    photoUrl: item.photoUrl,
    rewardNote: item.rewardNote,
  });
}

export async function createPublicReport(request, response) {
  const item = await Item.findOne({ tagId: request.params.tagId });
  if (!item) return response.status(404).json({ message: 'Tag not found' });
  if (request.body.website) return response.status(201).json({ ok: true });
  if (item.status === 'recovered') return response.status(409).json({ message: 'This item has already been recovered' });

  const key = item.id;
  const previous = pendingReports.get(key) || Promise.resolve();
  let release;
  const current = new Promise((resolve) => { release = resolve; });
  pendingReports.set(key, current);
  await previous;

  let report;
  try {
    const unread = await FoundReport.countDocuments({ itemId: item._id, status: 'new' });
    if (unread >= 50) return response.status(429).json({ message: 'Too many unread reports for this item' });
    report = await FoundReport.create({
      itemId: item._id,
      message: request.body.message,
      finderContact: request.body.finderContact,
      location: request.body.location,
    });
  } finally {
    release();
    if (pendingReports.get(key) === current) pendingReports.delete(key);
  }

  try {
    await notifyOwner(report, item);
  } catch (error) {
    console.error('Owner notification failed:', error.message);
  }
  return response.status(201).json({ ok: true });
}
