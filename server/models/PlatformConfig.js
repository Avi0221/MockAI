import mongoose from 'mongoose';

const platformConfigSchema = new mongoose.Schema(
  {
    heroTitle: {
      type: String,
      default: 'Master Your Next Technical Interview with Realistic AI Practice',
    },
    heroSubtitle: {
      type: String,
      default:
        'Practice resume-tailored or domain-specific interviews in English or Hindi with live voice interaction, privacy-first proctoring, and structured evaluation reports.',
    },
    aboutText: {
      type: String,
      default:
        'MockAI bridges the gap between studying concepts and performing under real interview pressure. Built for engineering candidates and career switchers, our adaptive AI interviewer probes your actual projects, asks realistic follow-ups, and delivers actionable rubric-backed feedback without storing any video or screen recordings.',
    },
    resumePromptGuidelines: {
      type: String,
      default:
        'Focus on real architectural trade-offs, scalability decisions, debugging stories, and hands-on contributions from the candidate’s listed projects and skills. Ask concise, practical questions rather than trivia.',
    },
    maxFollowUpsPerQuestion: {
      type: Number,
      default: 1,
      min: 0,
      max: 3,
    },
  },
  { timestamps: true }
);

const PlatformConfig = mongoose.model('PlatformConfig', platformConfigSchema);
export default PlatformConfig;
