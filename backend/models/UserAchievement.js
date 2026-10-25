import mongoose from 'mongoose';

const { Schema } = mongoose;

const userAchievementSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    achievement: { type: Schema.Types.ObjectId, ref: 'Achievement', required: true },
    achievementKey: { type: String, required: true },
    unlockedAt: { type: Date, default: Date.now },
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

// A user can unlock each achievement only once.
userAchievementSchema.index({ user: 1, achievement: 1 }, { unique: true });
userAchievementSchema.index({ user: 1, unlockedAt: -1 });

const UserAchievement = mongoose.model('UserAchievement', userAchievementSchema);

export default UserAchievement;