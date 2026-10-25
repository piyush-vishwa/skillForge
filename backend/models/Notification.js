import mongoose from 'mongoose';

const { Schema } = mongoose;

const notificationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['achievement', 'level_up', 'streak', 'goal', 'system'],
      default: 'system',
    },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    message: { type: String, trim: true, maxlength: 300, default: '' },
    link: { type: String, trim: true, maxlength: 200, default: '' },
    read: { type: Boolean, default: false },
    readAt: { type: Date, default: null },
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

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });
// Notifications are automatically removed after 90 days.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

const Notification = mongoose.model('Notification', notificationSchema);

export default Notification;