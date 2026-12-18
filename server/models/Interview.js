import mongoose from 'mongoose';

const transcriptEntrySchema = new mongoose.Schema(
  {
    sender: {
      type: String,
      enum: ['ai', 'student'],
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    questionType: {
      type: String,
      enum: ['core', 'followup'],
      default: 'core',
    },
    isSkipped: {
      type: Boolean,
      default: false,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const monitoringEventSchema = new mongoose.Schema(
  {
    eventType: {
      type: String,
      required: true,
    },
    details: {
      type: String,
      default: '',
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const interviewSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    mode: {
      type: String,
      enum: ['resume', 'domain'],
      required: true,
    },
    domainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Domain',
      default: null,
    },
    resumeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Resume',
      default: null,
    },
    config: {
      durationMinutes: {
        type: Number,
        enum: [15, 30, 45],
        default: 15,
      },
      difficulty: {
        type: String,
        enum: ['Beginner', 'Intermediate', 'Advanced'],
        default: 'Intermediate',
      },
      language: {
        type: String,
        enum: ['en-US', 'hi-IN'],
        default: 'en-US',
      },
      personality: {
        type: String,
        enum: ['Professional', 'Friendly', 'Strict'],
        default: 'Professional',
      },
    },
    status: {
      type: String,
      enum: ['setup', 'in_progress', 'paused', 'completed', 'abandoned'],
      default: 'setup',
    },
    transcript: [transcriptEntrySchema],
    monitoringEvents: [monitoringEventSchema],
    askedQuestionIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Question',
      },
    ],
    currentFollowUpCount: {
      type: Number,
      default: 0,
    },
    remainingSeconds: {
      type: Number,
      default: 900,
    },
    startedAt: {
      type: Date,
      default: null,
    },
    endedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

const Interview = mongoose.model('Interview', interviewSchema);
export default Interview;
