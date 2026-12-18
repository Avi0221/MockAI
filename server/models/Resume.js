import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, trim: true, default: '' },
    techStack: [{ type: String, trim: true }],
    summary: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const resumeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    fileType: {
      type: String,
      enum: ['pdf', 'docx'],
      required: true,
    },
    extractedText: {
      type: String,
      required: true,
    },
    parsedProfile: {
      skills: [{ type: String, trim: true }],
      projects: [projectSchema],
      experience: [{ type: String, trim: true }],
      education: [{ type: String, trim: true }],
    },
  },
  { timestamps: true }
);

const Resume = mongoose.model('Resume', resumeSchema);
export default Resume;
