import mongoose, { Schema } from 'mongoose';

const UserProgressSchema = new Schema(
  {
    userId: { type: String, required: true, index: true },
    topicSlug: { type: String, required: true },
    topicTitle: { type: String, required: true },
    status: {
      type: String,
      enum: ['brief_viewed', 'deep_dive_viewed', 'mastered'],
      default: 'brief_viewed',
    },
    mcqScore: { type: Number, default: null },
    mcqTotal: { type: Number, default: 3 },
    voiceScore: { type: Number, default: null },
    voiceTranscript: { type: String, default: null },
    voiceFeedback: { type: String, default: null },
    xpEarned: { type: Number, default: 0 },
    masteredAt: { type: String, default: null },
    /** Arcade cabinet formats cleared (XP claimed once per format). */
    gamesPlayed: { type: [String], default: [] },
    /** Whether the learner collected this topic's comic page into their Study Zine. */
    zineCollected: { type: Boolean, default: false },
  },
  { timestamps: true }
);

UserProgressSchema.index({ userId: 1, topicSlug: 1 }, { unique: true });

export const UserProgressModel =
  mongoose.models.UserProgress || mongoose.model('UserProgress', UserProgressSchema);
