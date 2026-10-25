import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { isValidTimezone } from '../utils/dateUtils.js';

const { Schema } = mongoose;

const refreshTokenSchema = new Schema(
  {
    tokenHash: { type: String, required: true },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now },
    userAgent: { type: String, default: '' },
  },
  { _id: false }
);

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [60, 'Name must be at most 60 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    // Stored as a bcrypt hash. Hidden from queries unless .select('+password').
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    bio: { type: String, trim: true, maxlength: 200, default: '' },
    timezone: {
      type: String,
      default: 'Asia/Kolkata',
      validate: { validator: isValidTimezone, message: 'Invalid timezone' },
    },
    weeklyGoalHours: { type: Number, default: 10, min: 1, max: 100 },
    preferences: {
      accent: {
        type: String,
        enum: ['violet', 'blue', 'emerald', 'orange'],
        default: 'violet',
      },
      showQuote: { type: Boolean, default: true },
      notificationsEnabled: { type: Boolean, default: true },
    },
    // Cached total of the XpEvent ledger. Only changed through awardXp().
    totalXp: { type: Number, default: 0, min: 0 },
    // Only SHA-256 hashes of refresh tokens are stored. Never sent to clients.
    refreshTokens: { type: [refreshTokenSchema], default: [], select: false },
    lastLoginAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        ret.id = String(ret._id);
        delete ret._id;
        delete ret.__v;
        delete ret.password;
        delete ret.refreshTokens;
        return ret;
      },
    },
  }
);

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password')) return next();
  try {
    this.password = await bcrypt.hash(this.password, 12);
    return next();
  } catch (error) {
    return next(error);
  }
});

// Requires the document to be loaded with .select('+password').
userSchema.methods.comparePassword = function comparePassword(candidate) {
  return bcrypt.compare(candidate, this.password);
};

const User = mongoose.model('User', userSchema);

export default User;