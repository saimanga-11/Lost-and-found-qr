import mongoose from 'mongoose';
import { nanoid } from 'nanoid';

const itemSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tagId: { type: String, default: () => nanoid(), unique: true, required: true },
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['bag', 'laptop', 'phone', 'wallet', 'keys', 'bike', 'other'], required: true },
  description: { type: String, default: '' },
  photoUrl: { type: String, default: '' },
  status: { type: String, enum: ['active', 'lost', 'recovered'], default: 'active' },
  rewardNote: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model('Item', itemSchema);
