import mongoose from 'mongoose';

const { Schema } = mongoose;

// Each condition type maps to a statistic computed in utils/achievementEngine.js
export const ACHIEVEMENT_CONDITIONS = [
  'streak_days', // best streak ever reached (consecutive qualifying days)
  'sessions_count', // completed sessions of at least 5 minutes
  'total_hours', // total completed study hours
  'topics_completed', // topics at 100%
  'goals_completed', // goals marked completed
  'weekly_goal_met', // 1 when this week's hours reach the weekly goal
  'early_sessions', // timer sessions (10+ min) started before 8 AM local time
  'notes_count', // notes written
  'active_days', // distinct qualifying study days
];

const achievementSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    description: { type: String, required: true, trim: true, maxlength: 200 },
    // Name of a Lucide icon, resolved on the frontend (e.g. "Crown", "Sunrise").
    icon: { type: String, default: 'Award' },
    color: { type: String, enum: ['violet', 'green', 'orange', 'blue'], default: 'violet' },
    conditionType: { type: String, enum: ACHIEVEMENT_CONDITIONS, required: true },
    threshold: { type: Number, required: true, min: 1 },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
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

achievementSchema.index({ isActive: 1, sortOrder: 1 });

const Achievement = mongoose.model('Achievement', achievementSchema);

export default Achievement;