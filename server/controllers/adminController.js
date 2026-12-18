import User from '../models/User.js';
import Domain from '../models/Domain.js';
import Question from '../models/Question.js';
import Interview from '../models/Interview.js';
import Report from '../models/Report.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';
import Transaction from '../models/Transaction.js';
import PlatformConfig from '../models/PlatformConfig.js';

export const getAnalytics = async (_req, res, next) => {
  try {
    const [totalStudents, totalInterviews, activeSubscriptions, revenueAgg, domainScoreAgg] =
      await Promise.all([
        User.countDocuments({ role: 'student' }),
        Interview.countDocuments(),
        User.countDocuments({
          role: 'student',
          'subscription.status': { $in: ['active', 'free_trial'] },
          'subscription.interviewsRemaining': { $gt: 0 },
        }),
        Transaction.aggregate([
          { $match: { status: 'paid' } },
          { $group: { _id: '$currency', totalRevenue: { $sum: '$amount' }, count: { $sum: 1 } } },
        ]),
        Report.aggregate([
          {
            $lookup: {
              from: 'interviews',
              localField: 'interviewId',
              foreignField: '_id',
              as: 'interview',
            },
          },
          { $unwind: '$interview' },
          {
            $lookup: {
              from: 'domains',
              localField: 'interview.domainId',
              foreignField: '_id',
              as: 'domain',
            },
          },
          {
            $project: {
              overallScore: 1,
              label: {
                $cond: [
                  { $eq: ['$interview.mode', 'resume'] },
                  'Resume-Based',
                  { $ifNull: [{ $arrayElemAt: ['$domain.title', 0] }, 'Domain'] },
                ],
              },
            },
          },
          {
            $group: {
              _id: '$label',
              avgScore: { $avg: '$overallScore' },
              count: { $sum: 1 },
            },
          },
          { $sort: { count: -1 } },
        ]),
      ]);

    const allReportsAvg =
      domainScoreAgg.length > 0
        ? Math.round(
            domainScoreAgg.reduce((acc, d) => acc + d.avgScore * d.count, 0) /
              domainScoreAgg.reduce((acc, d) => acc + d.count, 0)
          )
        : 0;

    res.json({
      totalStudents,
      totalInterviews,
      activeSubscriptions,
      averageScore: allReportsAvg,
      revenue: revenueAgg.map((r) => ({
        currency: r._id || 'INR',
        totalRevenue: r.totalRevenue,
        paidOrders: r.count,
      })),
      domainAverages: domainScoreAgg.map((d) => ({
        domain: d._id,
        avgScore: Math.round(d.avgScore),
        interviews: d.count,
      })),
    });
  } catch (error) {
    next(error);
  }
};

// Domain CRUD
export const getAllDomains = async (_req, res, next) => {
  try {
    const domains = await Domain.find().sort({ createdAt: -1 });
    const counts = await Question.aggregate([
      { $group: { _id: '$domainId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
    res.json({
      domains: domains.map((d) => ({
        ...d.toObject(),
        questionCount: countMap.get(d._id.toString()) || 0,
      })),
    });
  } catch (error) {
    next(error);
  }
};

export const createDomain = async (req, res, next) => {
  try {
    const { title, description = '', icon = 'Code2', isActive = true } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Domain title is required.' });
    }
    const slug = title
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    const domain = await Domain.create({
      title: title.trim(),
      slug,
      description,
      icon,
      isActive,
    });
    res.status(201).json({ domain });
  } catch (error) {
    next(error);
  }
};

export const updateDomain = async (req, res, next) => {
  try {
    const { title, description, icon, isActive } = req.body;
    const domain = await Domain.findById(req.params.id);
    if (!domain) return res.status(404).json({ message: 'Domain not found.' });

    if (title !== undefined) {
      domain.title = title.trim();
      domain.slug = title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
    }
    if (description !== undefined) domain.description = description;
    if (icon !== undefined) domain.icon = icon;
    if (isActive !== undefined) domain.isActive = Boolean(isActive);

    await domain.save();
    res.json({ domain });
  } catch (error) {
    next(error);
  }
};

export const toggleDomain = async (req, res, next) => {
  try {
    const domain = await Domain.findById(req.params.id);
    if (!domain) return res.status(404).json({ message: 'Domain not found.' });
    domain.isActive = !domain.isActive;
    await domain.save();
    res.json({ domain });
  } catch (error) {
    next(error);
  }
};

// Question Bank CRUD
export const getQuestions = async (req, res, next) => {
  try {
    const filter = {};
    if (req.query.domainId) filter.domainId = req.query.domainId;
    if (req.query.difficulty) filter.difficulty = req.query.difficulty;

    const questions = await Question.find(filter)
      .populate('domainId', 'title slug')
      .sort({ createdAt: -1 });
    res.json({ questions });
  } catch (error) {
    next(error);
  }
};

export const createQuestion = async (req, res, next) => {
  try {
    const { domainId, questionText, difficulty, expectedKeyPoints = [], tags = [] } = req.body;
    if (!domainId || !questionText || !difficulty) {
      return res.status(400).json({ message: 'domainId, questionText, and difficulty are required.' });
    }
    const question = await Question.create({
      domainId,
      questionText,
      difficulty,
      expectedKeyPoints: Array.isArray(expectedKeyPoints) ? expectedKeyPoints : [],
      tags: Array.isArray(tags) ? tags : [],
    });
    const populated = await question.populate('domainId', 'title slug');
    res.status(201).json({ question: populated });
  } catch (error) {
    next(error);
  }
};

export const updateQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    }).populate('domainId', 'title slug');
    if (!question) return res.status(404).json({ message: 'Question not found.' });
    res.json({ question });
  } catch (error) {
    next(error);
  }
};

export const deleteQuestion = async (req, res, next) => {
  try {
    const question = await Question.findByIdAndDelete(req.params.id);
    if (!question) return res.status(404).json({ message: 'Question not found.' });
    res.json({ message: 'Question deleted.' });
  } catch (error) {
    next(error);
  }
};

// Subscription Plans CRUD
export const getAllPlans = async (_req, res, next) => {
  try {
    const plans = await SubscriptionPlan.find().sort({ price: 1 });
    res.json({ plans });
  } catch (error) {
    next(error);
  }
};

export const createPlan = async (req, res, next) => {
  try {
    const { isDefaultFreeTrial } = req.body;
    if (isDefaultFreeTrial) {
      await SubscriptionPlan.updateMany({}, { isDefaultFreeTrial: false });
    }
    const plan = await SubscriptionPlan.create(req.body);
    res.status(201).json({ plan });
  } catch (error) {
    next(error);
  }
};

export const updatePlan = async (req, res, next) => {
  try {
    if (req.body.isDefaultFreeTrial) {
      await SubscriptionPlan.updateMany(
        { _id: { $ne: req.params.id } },
        { isDefaultFreeTrial: false }
      );
    }
    const plan = await SubscriptionPlan.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!plan) return res.status(404).json({ message: 'Plan not found.' });
    res.json({ plan });
  } catch (error) {
    next(error);
  }
};

// PlatformConfig
export const getPlatformConfig = async (_req, res, next) => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) {
      config = await PlatformConfig.create({});
    }
    res.json({ config });
  } catch (error) {
    next(error);
  }
};

export const updatePlatformConfig = async (req, res, next) => {
  try {
    let config = await PlatformConfig.findOne();
    if (!config) {
      config = await PlatformConfig.create(req.body);
    } else {
      Object.assign(config, req.body);
      await config.save();
    }
    res.json({ config });
  } catch (error) {
    next(error);
  }
};

// Users & Reports inspection
export const getUsers = async (req, res, next) => {
  try {
    const search = (req.query.q || '').trim();
    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } },
          ],
        }
      : {};

    const users = await User.find(filter)
      .select('-passwordHash')
      .populate('subscription.planId', 'name')
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ users });
  } catch (error) {
    next(error);
  }
};

export const updateUserByAdmin = async (req, res, next) => {
  try {
    const { isActive, interviewsRemaining, subscriptionStatus } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    if (typeof isActive === 'boolean') user.isActive = isActive;
    if (typeof interviewsRemaining === 'number' && interviewsRemaining >= 0) {
      user.subscription.interviewsRemaining = interviewsRemaining;
    }
    if (subscriptionStatus && ['active', 'expired', 'free_trial'].includes(subscriptionStatus)) {
      user.subscription.status = subscriptionStatus;
    }

    await user.save();
    const updated = await User.findById(user._id)
      .select('-passwordHash')
      .populate('subscription.planId', 'name');
    res.json({ user: updated });
  } catch (error) {
    next(error);
  }
};

export const getAdminReports = async (_req, res, next) => {
  try {
    const reports = await Report.find()
      .populate('studentId', 'name email')
      .populate({
        path: 'interviewId',
        select: 'mode domainId config startedAt endedAt status',
        populate: { path: 'domainId', select: 'title' },
      })
      .sort({ createdAt: -1 })
      .limit(100);

    res.json({ reports });
  } catch (error) {
    next(error);
  }
};
