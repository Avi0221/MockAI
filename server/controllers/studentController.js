import Interview from '../models/Interview.js';
import Report from '../models/Report.js';
import Domain from '../models/Domain.js';
import Question from '../models/Question.js';
import User from '../models/User.js';

export const getStudentDashboard = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-passwordHash')
      .populate('subscription.planId')
      .populate('activeResumeId');

    const interviews = await Interview.find({ studentId: req.user._id })
      .populate('domainId', 'title slug icon')
      .populate('resumeId', 'fileName')
      .sort({ createdAt: -1 })
      .limit(50);

    const reports = await Report.find({ studentId: req.user._id }).sort({ createdAt: 1 });
    const reportByInterviewId = new Map(
      reports.map((r) => [r.interviewId.toString(), r])
    );

    const completedCount = interviews.filter((i) => i.status === 'completed').length;
    const totalScore = reports.reduce((sum, r) => sum + (r.overallScore || 0), 0);
    const averageScore = reports.length > 0 ? Math.round(totalScore / reports.length) : 0;

    // Determine strongest domain
    const domainScoreMap = new Map();
    for (const interview of interviews) {
      if (interview.status !== 'completed') continue;
      const report = reportByInterviewId.get(interview._id.toString());
      if (!report) continue;
      const label = interview.mode === 'resume' ? 'Resume-Based' : interview.domainId?.title || 'Domain';
      const entry = domainScoreMap.get(label) || { sum: 0, count: 0 };
      entry.sum += report.overallScore;
      entry.count += 1;
      domainScoreMap.set(label, entry);
    }

    let strongestDomain = 'N/A';
    let bestDomainAvg = -1;
    for (const [label, stats] of domainScoreMap.entries()) {
      const avg = stats.sum / stats.count;
      if (avg > bestDomainAvg) {
        bestDomainAvg = avg;
        strongestDomain = label;
      }
    }

    // Score progression & aggregated weak topics
    const scoreHistory = reports.map((r, idx) => {
      const matchingInterview = interviews.find((i) => i._id.toString() === r.interviewId.toString());
      return {
        label: `#${idx + 1}`,
        date: r.createdAt,
        score: r.overallScore,
        domain:
          matchingInterview?.mode === 'resume'
            ? 'Resume'
            : matchingInterview?.domainId?.title || 'Interview',
        rubricScores: r.rubricScores,
      };
    });

    const topicCounts = new Map();
    for (const r of reports) {
      for (const topic of r.suggestedTopics || []) {
        topicCounts.set(topic, (topicCounts.get(topic) || 0) + 1);
      }
    }
    const recurringWeakTopics = [...topicCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([topic, count]) => ({ topic, count }));

    // Aggregate average rubric for radar chart
    const avgRubric = {
      technicalKnowledge: 0,
      problemSolving: 0,
      answerRelevance: 0,
      communicationSkills: 0,
      professionalism: 0,
    };
    if (reports.length > 0) {
      for (const r of reports) {
        avgRubric.technicalKnowledge += r.rubricScores?.technicalKnowledge || 0;
        avgRubric.problemSolving += r.rubricScores?.problemSolving || 0;
        avgRubric.answerRelevance += r.rubricScores?.answerRelevance || 0;
        avgRubric.communicationSkills += r.rubricScores?.communicationSkills || 0;
        avgRubric.professionalism += r.rubricScores?.professionalism || 0;
      }
      for (const key of Object.keys(avgRubric)) {
        avgRubric[key] = Math.round(avgRubric[key] / reports.length);
      }
    }

    const history = interviews.map((interview) => {
      const r = reportByInterviewId.get(interview._id.toString());
      return {
        _id: interview._id,
        mode: interview.mode,
        domain: interview.domainId,
        resume: interview.resumeId,
        config: interview.config,
        status: interview.status,
        startedAt: interview.startedAt,
        endedAt: interview.endedAt,
        createdAt: interview.createdAt,
        overallScore: r ? r.overallScore : null,
        hasReport: Boolean(r),
      };
    });

    res.json({
      user,
      kpis: {
        totalInterviews: interviews.length,
        completedInterviews: completedCount,
        averageScore,
        strongestDomain,
        remainingCredits: user?.subscription?.interviewsRemaining ?? 0,
      },
      scoreHistory,
      avgRubric,
      recurringWeakTopics,
      history,
    });
  } catch (error) {
    next(error);
  }
};

export const getActiveDomains = async (_req, res, next) => {
  try {
    const domains = await Domain.find({ isActive: true }).sort({ title: 1 });
    const counts = await Question.aggregate([
      { $group: { _id: { domainId: '$domainId', difficulty: '$difficulty' }, count: { $sum: 1 } } },
    ]);

    const countMap = new Map();
    for (const row of counts) {
      const id = row._id.domainId.toString();
      const current = countMap.get(id) || { total: 0, Beginner: 0, Intermediate: 0, Advanced: 0 };
      current[row._id.difficulty] = row.count;
      current.total += row.count;
      countMap.set(id, current);
    }

    const enriched = domains.map((d) => ({
      ...d.toObject(),
      questionStats: countMap.get(d._id.toString()) || { total: 0, Beginner: 0, Intermediate: 0, Advanced: 0 },
    }));

    res.json({ domains: enriched });
  } catch (error) {
    next(error);
  }
};
