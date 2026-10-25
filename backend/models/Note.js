import mongoose from 'mongoose';

const { Schema } = mongoose;

const noteSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    content: { type: String, trim: true, maxlength: 10000, default: '' },
    topic: { type: Schema.Types.ObjectId, ref: 'LearningTopic', default: null },
    tags: {
      type: [{ type: String, trim: true, lowercase: true, maxlength: 30 }],
      default: [],
      validate: {
        validator: (arr) => arr.length <= 10,
        message: 'A note can have at most 10 tags',
      },
    },
    pinned: { type: Boolean, default: false },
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

noteSchema.index({ user: 1, updatedAt: -1 });
noteSchema.index({ user: 1, topic: 1, updatedAt: -1 });

const Note = mongoose.model('Note', noteSchema);

export default Note;