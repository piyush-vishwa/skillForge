import mongoose from 'mongoose';

const { Schema } = mongoose;

const learningTopicSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: {
      type: String,
      required: [true, 'Topic name is required'],
      trim: true,
      maxlength: [80, 'Topic name must be at most 80 characters'],
    },
    category: { type: String, trim: true, maxlength: 40, default: 'General' },
    description: { type: String, trim: true, maxlength: 300, default: '' },
    color: {
      type: String,
      default: '#8b5cf6',
      match: [/^#[0-9a-fA-F]{6}$/, 'Color must be a hex value like #8b5cf6'],
    },
    progress: { type: Number, default: 0, min: 0, max: 100 },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'completed'],
      default: 'not_started',
    },
    completedAt: { type: Date, default: null },
    lastStudiedAt: { type: Date, default: null },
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

// Status is always derived from progress so the two can never disagree.
learningTopicSchema.pre('validate', function syncStatus(next) {
  if (this.progress >= 100) {
    this.status = 'completed';
    if (!this.completedAt) this.completedAt = new Date();
  } else {
    this.status = this.progress > 0 ? 'in_progress' : 'not_started';
    this.completedAt = null;
  }
  next();
});

// One topic name per user (case-insensitive).
learningTopicSchema.index(
  { user: 1, name: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } }
);
learningTopicSchema.index({ user: 1, updatedAt: -1 });

const LearningTopic = mongoose.model('LearningTopic', learningTopicSchema);

export default LearningTopic;