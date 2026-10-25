import mongoose from 'mongoose';
import { XP_EVENT_TYPES } from '../utils/xp.js';

const { Schema } = mongoose;

// Append-only XP ledger. The unique (user, key) index is what prevents the
// same event (for example the same study session) from paying XP twice.
const xpEventSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: Object.values(XP_EVENT_TYPES), required: true },
    key: { type: String, required: true },
    xp: { type: Number, required: true, min: 1 },
    description: { type: String, default: '' },
    // Date key (user's timezone) the XP belongs to, used for weekly XP stats.
    dateKey: { type: String, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

xpEventSchema.index({ user: 1, key: 1 }, { unique: true });
xpEventSchema.index({ user: 1, dateKey: 1 });
xpEventSchema.index({ user: 1, createdAt: -1 });

const XpEvent = mongoose.model('XpEvent', xpEventSchema);

export default XpEvent;