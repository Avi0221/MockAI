import { z } from 'zod';
import Interview from '../models/Interview.js';
import Domain from '../models/Domain.js';
import Question from '../models/Question.js';
import Resume from '../models/Resume.js';
import Report from '../models/Report.js';
import User from '../models/User.js';
import PlatformConfig from '../models/PlatformConfig.js';
import {
  generateOpeningQuestion,
  generateNextTurn,
  evaluateInterview,
} from '../services/aiService.js';

const createInterviewSchema = z.object({
  mode: z.enum(['resume', 'domain']),
  domainId: z.string().nullable().optional(),
  resumeId: z.string().nullable().optional(),
  config: z.object({
    durationMinutes: z.union([z.literal(15), z.literal(30), z.literal(45)]),
    difficulty: z.enum(['Beginner', 'Intermediate', 'Advanced']),
    language: z.enum(['en-US', 'hi-IN']),
    personality: z.enum(['Professional', 'Friendly', 'Strict']).default('Professional'),
  }),
});

const ensureAccess = (interview, user) => {
  if (!interview || !user) return false;
  if (user.role === 'admin') return true;
  const ownerId = interview.studentId?._id || interview.studentId;
  return Boolean(ownerId && ownerId.toString() === user._id.toString());
};

const finalizeAndCreateReport = async (interview) => {
  const existing = await Report.findOne({ interviewId: interview._id });
  if (existing) return existing;

  // Build map of expected key points from asked questions if domain mode
  const expectedPointsMap = new Map();
  if (interview.askedQuestionIds?.length > 0) {
    const bankQuestions = await Question.find({ _id: { $in: interview.askedQuestionIds } });
    for (const q of bankQuestions) {
      expectedPointsMap.set(q.questionText, q.expectedKeyPoints || []);
    }
  }

  const evaluation = await evaluateInterview(interview, expectedPointsMap);
  const report = await Report.create({
    interviewId: interview._id,
    studentId: interview.studentId,
    ...evaluation,
  });

  return report;
};

export const createInterview = async (req, res, next) => {
  try {
    const parsed = createInterviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }

    const { mode, domainId, resumeId, config } = parsed.data;
    const user = await User.findById(req.user._id).populate('subscription.planId');

    if (user.role !== 'admin') {
      const remaining = user.subscription?.interviewsRemaining ?? 0;
      if (remaining <= 0) {
        return res.status(403).json({
          message: 'You have 0 interview credits remaining. Please upgrade your subscription plan.',
        });
      }

      if (user.subscription?.expiresAt && new Date(user.subscription.expiresAt) < new Date()) {
        return res.status(403).json({
          message: 'Your subscription has expired. Please renew or purchase a plan.',
        });
      }

      const allowedDurations = user.subscription?.planId?.allowedDurations;
      if (Array.isArray(allowedDurations) && allowedDurations.length > 0) {
        if (!allowedDurations.includes(config.durationMinutes)) {
          return res.status(403).json({
            message: `Your current plan allows ${allowedDurations.join(', ')}-minute interviews. Upgrade for ${config.durationMinutes}-minute sessions.`,
          });
        }
      }
    }

    let resolvedDomainId = null;
    let resolvedResumeId = null;

    if (mode === 'domain') {
      if (!domainId) {
        return res.status(400).json({ message: 'Please select a job domain.' });
      }
      const domain = await Domain.findOne({ _id: domainId, isActive: true });
      if (!domain) {
        return res.status(404).json({ message: 'Selected domain not found or inactive.' });
      }
      resolvedDomainId = domain._id;
    } else {
      const targetResumeId = resumeId || user.activeResumeId;
      if (!targetResumeId) {
        return res.status(400).json({
          message: 'Please upload and select a resume before starting a Resume-Based interview.',
        });
      }
      const resume = await Resume.findOne({ _id: targetResumeId, userId: user._id });
      if (!resume) {
        return res.status(404).json({ message: 'Selected resume not found.' });
      }
      resolvedResumeId = resume._id;
    }

    const interview = await Interview.create({
      studentId: user._id,
      mode,
      domainId: resolvedDomainId,
      resumeId: resolvedResumeId,
      config,
      status: 'setup',
      remainingSeconds: config.durationMinutes * 60,
    });

    res.status(201).json({ interview });
  } catch (error) {
    next(error);
  }
};

export const getInterviewById = async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id)
      .populate('domainId', 'title slug description icon')
      .populate('resumeId', 'fileName parsedProfile');

    if (!interview) {
      return res.status(404).json({ message: 'Interview session not found.' });
    }
    if (!ensureAccess(interview, req.user)) {
      return res.status(403).json({ message: 'Forbidden: you do not own this interview session.' });
    }

    res.json({ interview });
  } catch (error) {
    next(error);
  }
};

export const startInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id)
      .populate('domainId')
      .populate('resumeId');

    if (!interview) {
      return res.status(404).json({ message: 'Interview session not found.' });
    }
    if (!ensureAccess(interview, req.user)) {
      return res.status(403).json({ message: 'Forbidden.' });
    }

    if (interview.status === 'completed') {
      return res.status(400).json({ message: 'This interview is already completed.' });
    }

    // If already started earlier (e.g., page refresh or resuming paused session), return existing state cleanly
    if (['in_progress', 'paused'].includes(interview.status) && interview.transcript.length > 0) {
      if (interview.status === 'paused') {
        interview.status = 'in_progress';
        await interview.save();
      }
      return res.json({ interview });
    }

    // Atomically deduct 1 credit on initial transition from setup -> in_progress
    if (interview.status === 'setup' && req.user.role !== 'admin') {
      const updatedUser = await User.findOneAndUpdate(
        {
          _id: interview.studentId,
          'subscription.interviewsRemaining': { $gt: 0 },
        },
        { $inc: { 'subscription.interviewsRemaining': -1 } },
        { new: true }
      );
      if (!updatedUser) {
        return res.status(403).json({
          message: 'No interview credits remaining to start this session.',
        });
      }
    }

    const platformConfig = await PlatformConfig.findOne();
    let candidateQuestions = [];
    if (interview.mode === 'domain' && interview.domainId) {
      candidateQuestions = await Question.find({
        domainId: interview.domainId._id,
        difficulty: interview.config.difficulty,
      });
      if (candidateQuestions.length === 0) {
        candidateQuestions = await Question.find({ domainId: interview.domainId._id });
      }
    }

    const opening = await generateOpeningQuestion({
      interview,
      domain: interview.domainId,
      candidateQuestions,
      resume: interview.resumeId,
      platformConfig,
    });

    interview.status = 'in_progress';
    interview.startedAt = interview.startedAt || new Date();
    interview.currentFollowUpCount = 0;
    if (opening.sourceQuestionId) {
      interview.askedQuestionIds.push(opening.sourceQuestionId);
    }
    interview.transcript.push({
      sender: 'ai',
      text: opening.questionText,
      questionType: 'core',
      isSkipped: false,
      timestamp: new Date(),
    });

    await interview.save();

    res.json({ interview, currentQuestion: opening.questionText });
  } catch (error) {
    next(error);
  }
};

export const submitAnswer = async (req, res, next) => {
  try {
    const { answerText = '', isSkipped = false, remainingSeconds } = req.body;

    const interview = await Interview.findById(req.params.id)
      .populate('domainId')
      .populate('resumeId');

    if (!interview) {
      return res.status(404).json({ message: 'Interview not found.' });
    }
    if (!ensureAccess(interview, req.user)) {
      return res.status(403).json({ message: 'Forbidden.' });
    }
    if (interview.status === 'completed') {
      return res.status(400).json({ message: 'Interview already completed.' });
    }

    const cleanedAnswer = isSkipped
      ? '[Candidate skipped this question]'
      : String(answerText).trim() || '[No verbal response provided]';

    interview.transcript.push({
      sender: 'student',
      text: cleanedAnswer,
      questionType: interview.currentFollowUpCount > 0 ? 'followup' : 'core',
      isSkipped: Boolean(isSkipped),
      timestamp: new Date(),
    });

    if (typeof remainingSeconds === 'number' && remainingSeconds >= 0) {
      interview.remainingSeconds = remainingSeconds;
    }

    // Pick next unused question from MongoDB Question bank for domain mode
    let nextCandidateQuestion = null;
    if (interview.mode === 'domain' && interview.domainId) {
      nextCandidateQuestion = await Question.findOne({
        domainId: interview.domainId._id,
        difficulty: interview.config.difficulty,
        _id: { $nin: interview.askedQuestionIds },
      });
      if (!nextCandidateQuestion) {
        nextCandidateQuestion = await Question.findOne({
          domainId: interview.domainId._id,
          _id: { $nin: interview.askedQuestionIds },
        });
      }
    }

    let activeResume = interview.resumeId;
    if (interview.mode === 'domain' && !activeResume && req.user?.activeResumeId) {
      activeResume = await Resume.findById(req.user.activeResumeId);
    }

    const platformConfig = await PlatformConfig.findOne();
    const nextTurn = await generateNextTurn({
      interview,
      domain: interview.domainId,
      nextCandidateQuestion,
      resume: activeResume,
      platformConfig,
      lastStudentAnswer: cleanedAnswer,
      wasSkipped: Boolean(isSkipped),
    });

    if (nextTurn.isFollowUp) {
      interview.currentFollowUpCount += 1;
    } else {
      interview.currentFollowUpCount = 0;
    }

    if (nextTurn.sourceQuestionId) {
      interview.askedQuestionIds.push(nextTurn.sourceQuestionId);
    }

    interview.transcript.push({
      sender: 'ai',
      text: nextTurn.questionText,
      questionType: nextTurn.questionType || 'core',
      isSkipped: false,
      timestamp: new Date(),
    });

    if (nextTurn.isCompleted) {
      interview.status = 'completed';
      interview.endedAt = new Date();
      await interview.save();
      const report = await finalizeAndCreateReport(interview);
      return res.json({
        interview,
        isCompleted: true,
        nextQuestion: nextTurn.questionText,
        reportId: report._id,
      });
    }

    await interview.save();
    res.json({
      interview,
      isCompleted: false,
      nextQuestion: nextTurn.questionText,
      questionType: nextTurn.questionType,
    });
  } catch (error) {
    next(error);
  }
};

export const logMonitoringEvent = async (req, res, next) => {
  try {
    const { eventType, details = '', pauseSession = false, remainingSeconds } = req.body;
    if (!eventType) {
      return res.status(400).json({ message: 'eventType is required.' });
    }

    const interview = await Interview.findById(req.params.id);
    if (!interview) {
      return res.status(404).json({ message: 'Interview not found.' });
    }
    if (!ensureAccess(interview, req.user)) {
      return res.status(403).json({ message: 'Forbidden.' });
    }

    interview.monitoringEvents.push({
      eventType: String(eventType),
      details: String(details),
      timestamp: new Date(),
    });

    if (pauseSession && interview.status === 'in_progress') {
      interview.status = 'paused';
    }
    if (typeof remainingSeconds === 'number' && remainingSeconds >= 0) {
      interview.remainingSeconds = remainingSeconds;
    }

    await interview.save();
    res.json({ status: interview.status, monitoringEventsCount: interview.monitoringEvents.length });
  } catch (error) {
    next(error);
  }
};

export const pauseInterview = async (req, res, next) => {
  try {
    const { remainingSeconds } = req.body;
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: 'Interview not found.' });
    if (!ensureAccess(interview, req.user)) return res.status(403).json({ message: 'Forbidden.' });

    if (interview.status === 'in_progress') {
      interview.status = 'paused';
      if (typeof remainingSeconds === 'number') {
        interview.remainingSeconds = remainingSeconds;
      }
      await interview.save();
    }
    res.json({ interview });
  } catch (error) {
    next(error);
  }
};

export const resumeInterview = async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id);
    if (!interview) return res.status(404).json({ message: 'Interview not found.' });
    if (!ensureAccess(interview, req.user)) return res.status(403).json({ message: 'Forbidden.' });

    if (interview.status === 'paused') {
      interview.status = 'in_progress';
      interview.monitoringEvents.push({
        eventType: 'session_resumed',
        details: 'Student restored screen share and media permissions and resumed session.',
        timestamp: new Date(),
      });
      await interview.save();
    }
    res.json({ interview });
  } catch (error) {
    next(error);
  }
};

export const endInterview = async (req, res, next) => {
  try {
    const { remainingSeconds = 0, reason = 'user_ended' } = req.body || {};
    const interview = await Interview.findById(req.params.id);

    if (!interview) {
      return res.status(404).json({ message: 'Interview not found.' });
    }
    if (!ensureAccess(interview, req.user)) {
      return res.status(403).json({ message: 'Forbidden.' });
    }

    if (interview.status !== 'completed') {
      interview.status = 'completed';
      interview.endedAt = new Date();
      interview.remainingSeconds = Math.max(0, Number(remainingSeconds) || 0);
      interview.monitoringEvents.push({
        eventType: 'session_ended',
        details: `Interview concluded (${reason}).`,
        timestamp: new Date(),
      });
      await interview.save();
    }

    const report = await finalizeAndCreateReport(interview);
    res.json({ interview, report });
  } catch (error) {
    next(error);
  }
};

export const getInterviewReport = async (req, res, next) => {
  try {
    const interview = await Interview.findById(req.params.id)
      .populate('domainId', 'title slug icon')
      .populate('resumeId', 'fileName parsedProfile')
      .populate('studentId', 'name email');

    if (!interview) {
      return res.status(404).json({ message: 'Interview not found.' });
    }
    if (!ensureAccess(interview, req.user)) {
      return res.status(403).json({ message: 'Forbidden.' });
    }

    let report = await Report.findOne({ interviewId: interview._id });
    if (!report && interview.status === 'completed') {
      report = await finalizeAndCreateReport(interview);
    }

    if (!report) {
      return res.status(404).json({ message: 'Report not yet generated for this interview.' });
    }

    res.json({ report, interview });
  } catch (error) {
    next(error);
  }
};
