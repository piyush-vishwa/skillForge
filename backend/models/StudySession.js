import mongoose from 'mongoose';

const { Schema } = mongoose;

const studySessionSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    topic: { type: Schema.Types.ObjectId, ref: 'LearningTopic', required: true },
    notes: { type: String, trim: true, maxlength: 500, default: '' },

    // timer: started/paused/ended live. manual: logged after the fact.
    source: { type: String, enum: ['timer', 'manual'], default: 'timer' },
    status: { type: String, enum: ['active', 'paused', 'completed'], default: 'active' },

    // true while the session is active or paused. A partial unique index below
    // guarantees a user can have at most one open session.
    isOpen: { type: Boolean, default: false },

    startedAt: { type: Date, required: true },
    endedAt: { type: Date, default: null },

    // Timer bookkeeping: seconds banked from finished running segments, and the
    // moment the current running segment began (null while paused).
    accumulatedSeconds: { type: Number, default: 0, min: 0 },
    lastResumedAt: { type: Date, default: null },

    // Final saved duration (only meaningful when status is completed).
    durationSeconds: { type: Number, default: 0, min: 0 },

    // Study day as a date key in the user's timezone (based on startedAt).
    dateKey: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    // Local hour (0-23) when a timer session started. Null for manual sessions.
    startHour: { type: Number, default: null, min: 0, max: 23 },
    timezone: { type: String, default: 'Asia/Kolkata' },

    xpAwarded: { type: Number, default: 0, min: 0 },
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

studySessionSchema.pre('validate', function syncOpen(next) {
  this.isOpen = this.status !== 'completed';
  next();
});

// Seconds studied so far for a timer session (never counts paused time).
studySessionSchema.methods.currentElapsedSeconds = function currentElapsedSeconds(
  now = new Date()
) {
  let total = this.accumulatedSeconds || 0;
  if (this.status === 'active' && this.lastResumedAt) {
    total += Math.max(0, Math.floor((now.getTime() - this.lastResumedAt.getTime()) / 1000));
  }
  return total;
};

studySessionSchema.index({ user: 1, dateKey: 1 });
studySessionSchema.index({ user: 1, topic: 1, dateKey: 1 });
studySessionSchema.index({ user: 1, status: 1, startedAt: -1 });
studySessionSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: { isOpen: true },
    name: 'one_open_session_per_user',
  }
);

const StudySession = mongoose.model('StudySession', studySessionSchema);

export default StudySession;