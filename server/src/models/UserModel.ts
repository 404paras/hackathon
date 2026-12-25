import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    isDemo: { type: Boolean, default: false },
    fieldOfStudy: { type: String, required: true, trim: true },
    fieldsOfStudy: { type: [String], default: undefined },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'beginner' },
    goal: { type: String, required: true, trim: true },
    goals: { type: [String], default: undefined },
    preferredLang: { type: String, default: 'en-IN' },
    streakCount: { type: Number, default: 0 },
    lastActiveDate: { type: String, default: null },
    totalXp: { type: Number, default: 0 },
    learningPath: { type: Schema.Types.Mixed, default: null },
    learningPaths: { type: [Schema.Types.Mixed], default: [] },
    activeLearningPathId: { type: String, default: null },
    dailySparkTitle: { type: String, default: undefined },
    dailySparkTeaser: { type: String, default: undefined },
    dailySparkDate: { type: String, default: undefined },
  },
  { timestamps: true }
);

export const UserModel = mongoose.models.User || mongoose.model('User', UserSchema);
