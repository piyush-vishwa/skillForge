import mongoose from 'mongoose';

const { Schema } = mongoose;

const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

const learningGoalSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: {
      type: String,
      required: [true, 'Goal title is required'],
      trim: true,
      maxlength: [120, 'Title must be at most 120 characters'],
    },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    // Optional link to a topic. Hour goals with a topic count only that topic's
    // sessions; without a topic they count all study time.
    topic: { type: Schema.Types.ObjectId, ref: 'LearningTopic', default: null },
    category: { type: String, trim: true, maxlength: 40, default: '' },

    // daily/weekly: progress window is the current day/week (recurring target).
    // one_time: progress window is startDate..dueDate.
    type: { type: String, enum: ['daily', 'weekly', 'one_time'], default: 'one_time' },

    // hours: progress is calculated from logged study sessions.
    // quantity: progress is currentQuantity (e.g. chapters, problems), capped at the target.
    targetType: { type: String, enum: ['hours', 'quantity'], default: 'hours' },
    targetValue: {
      type: Number,
      required: [true, 'Target is required'],
      min: [0.25, 'Target must be greater than zero'],
      max: [10000, 'Target is too large'],
    },
    unit: { type: String, trim: true, maxlength: 20, default: '' },
    currentQuantity: { type: Number, default: 0, min: 0 },

    // Date keys "YYYY-MM-DD" in the user's timezone.
    startDate: {
      type: String,
      required: true,
      match: [DATE_KEY, 'startDate must be YYYY-MM-DD'],
    },
    dueDate: {
      type: String,
      default: null,
      validate: {
        validator: (v) => v === null || v === undefined || DATE_KEY.test(v),
        message: 'dueDate must be YYYY-MM-DD',
      },
    },

    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['active', 'completed', 'archived'], default: 'active' },
    completedAt: { type: Date, default: null },
    // Final progress value frozen at completion (hours or quantity).
    completedValue: { type: Number, default: null },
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

learningGoalSchema.pre('validate', function checkDates(next) {
  if (this.dueDate && this.startDate && this.dueDate < this.startDate) {
    this.invalidate('dueDate', 'Due date cannot be before the start date');
  }
  if (this.status !== 'completed') {
    this.completedAt = null;
    this.completedValue = null;
  }
  next();
});

learningGoalSchema.index({ user: 1, status: 1, type: 1 });
learningGoalSchema.index({ user: 1, topic: 1 });
learningGoalSchema.index({ user: 1, dueDate: 1 });

const LearningGoal = mongoose.model('LearningGoal', learningGoalSchema);

export default LearningGoal;