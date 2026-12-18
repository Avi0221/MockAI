import mongoose from 'mongoose';

const questionEvalSchema = new mongoose.Schema(
  {
    question: { type: String, required: true },
    studentAnswer: { type: String, default: '' },
    score: { type: Number, min: 0, max: 10, default: 0 },
    feedback: { type: String, default: '' },
    expectedKeyPoints: [{ type: String }],
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    interviewId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Interview',
      unique: true,
      required: true,
    },
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    overallScore: {
      type: Number,
      min: 0,
      max: 100,
      required: true,
    },
    rubricScores: {
      technicalKnowledge: { type: Number, min: 0, max: 100, default: 0 },
      problemSolving: { type: Number, min: 0, max: 100, default: 0 },
      answerRelevance: { type: Number, min: 0, max: 100, default: 0 },
      communicationSkills: { type: Number, min: 0, max: 100, default: 0 },
      professionalism: { type: Number, min: 0, max: 100, default: 0 },
    },
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    improvements: [{ type: String }],
    suggestedTopics: [{ type: String }],
    questionWiseEvaluation: [questionEvalSchema],
    monitoringSummary: {
      totalTabSwitches: { type: Number, default: 0 },
      screenShareInterruptions: { type: Number, default: 0 },
      reviewNotes: {
        type: String,
        default: 'No significant session interruptions recorded.',
      },
    },
  },
  { timestamps: true }
);

const Report = mongoose.model('Report', reportSchema);
export default Report;
