import mongoose, { Schema } from 'mongoose';

const TopicSchema = new Schema(
  {
    slug: { type: String, required: true, index: true },
    title: { type: String, required: true },
    field: { type: String, required: true },
    level: { type: String, enum: ['beginner', 'intermediate', 'advanced'], required: true },
    style: { type: String, enum: ['eli12', 'practical', 'interview'], required: true },
    brief: { type: Schema.Types.Mixed, default: undefined },
    deepDive: { type: Schema.Types.Mixed, default: undefined },
    quiz: { type: Schema.Types.Mixed, default: undefined },
    /** Mini-game cabinets cached per format key (e.g. games.sort-rush). */
    games: { type: Schema.Types.Mixed, default: undefined },
    /** Comic-strip Study Zine page generated on mastery. */
    zine: { type: Schema.Types.Mixed, default: undefined },
  },
  { timestamps: true }
);

TopicSchema.index({ slug: 1, level: 1, style: 1 }, { unique: true });

export const TopicModel = mongoose.models.Topic || mongoose.model('Topic', TopicSchema);
