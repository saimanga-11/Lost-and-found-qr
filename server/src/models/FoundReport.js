import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema({
  lat: { type: Number, required: true, min: -90, max: 90 },
  lng: { type: Number, required: true, min: -180, max: 180 },
}, { _id: false });

const foundReportSchema = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, ref: 'Item', required: true, index: true },
  message: { type: String, required: true, trim: true, minlength: 1, maxlength: 1000 },
  finderContact: { type: String, trim: true, maxlength: 100 },
  location: { type: locationSchema },
  status: { type: String, enum: ['new', 'read', 'resolved'], default: 'new' },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('FoundReport', foundReportSchema);
