import mongoose from 'mongoose';
import Item from '../models/Item.js';
import FoundReport from '../models/FoundReport.js';

async function ownedItems(userId) {
  return Item.find({ ownerId: userId }).select('name type');
}

function reportResponse(report, item) {
  return {
    id: report._id.toString(),
    message: report.message,
    finderContact: report.finderContact ?? null,
    location: report.location ? { lat: report.location.lat, lng: report.location.lng } : null,
    status: report.status,
    createdAt: report.createdAt,
    item: { id: item._id.toString(), name: item.name, type: item.type },
  };
}

export async function listReports(request, response) {
  const { status, limit, before } = request.validatedQuery;
  const items = await ownedItems(request.user.id);
  const itemsById = new Map(items.map((item) => [item.id, item]));
  const filter = { itemId: { $in: items.map((item) => item._id) } };
  if (status) filter.status = status;
  if (before) {
    const cursor = await FoundReport.findOne({ _id: before, itemId: filter.itemId }).select('createdAt');
    if (!cursor) return response.status(404).json({ message: 'Report not found' });
    filter.$or = [
      { createdAt: { $lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, _id: { $lt: cursor._id } },
    ];
  }
  const reports = await FoundReport.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit + 1);
  const hasMore = reports.length > limit;
  const page = reports.slice(0, limit);
  return response.json({
    reports: page.map((report) => reportResponse(report, itemsById.get(report.itemId.toString()))),
    nextCursor: hasMore ? page[page.length - 1]._id.toString() : null,
  });
}

export async function unreadCount(request, response) {
  const items = await ownedItems(request.user.id);
  const count = await FoundReport.countDocuments({ itemId: { $in: items.map((item) => item._id) }, status: 'new' });
  return response.json({ count });
}

export async function updateReport(request, response) {
  const items = await ownedItems(request.user.id);
  const report = await FoundReport.findOneAndUpdate(
    { _id: request.params.id, itemId: { $in: items.map((item) => item._id) } },
    { status: request.body.status },
    { new: true, runValidators: true },
  );
  if (!report) return response.status(404).json({ message: 'Report not found' });
  const item = items.find((entry) => entry.id === report.itemId.toString());
  return response.json({ report: reportResponse(report, item) });
}

export async function deleteReport(request, response) {
  const items = await ownedItems(request.user.id);
  const report = await FoundReport.findOneAndDelete({
    _id: request.params.id,
    itemId: { $in: items.map((item) => item._id) },
  });
  if (!report) return response.status(404).json({ message: 'Report not found' });
  return response.json({ message: 'Report deleted' });
}

export function validateReportId(request, response, next) {
  if (!mongoose.isValidObjectId(request.params.id)) return response.status(400).json({ message: 'Invalid report id' });
  return next();
}
