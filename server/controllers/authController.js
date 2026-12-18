import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User.js';
import SubscriptionPlan from '../models/SubscriptionPlan.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required').toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

const signToken = (user) => {
  const secret = process.env.JWT_SECRET || 'dev_jwt_secret_change_in_production';
  return jwt.sign({ id: user._id, role: user.role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

const sanitizeUser = (userDoc) => {
  const obj = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete obj.passwordHash;
  return obj;
};

export const register = async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }

    const { name, email, password } = parsed.data;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Fetch dynamic Free Trial plan from MongoDB
    const freeTrialPlan = await SubscriptionPlan.findOne({
      isDefaultFreeTrial: true,
      isActive: true,
    });

    const subscription = freeTrialPlan
      ? {
          planId: freeTrialPlan._id,
          status: 'free_trial',
          interviewsRemaining: freeTrialPlan.interviewCredits,
          expiresAt: new Date(Date.now() + freeTrialPlan.durationDays * 24 * 60 * 60 * 1000),
        }
      : {
          planId: null,
          status: 'free_trial',
          interviewsRemaining: 1,
          expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        };

    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'student',
      subscription,
    });

    const populatedUser = await User.findById(user._id)
      .select('-passwordHash')
      .populate('subscription.planId');

    const token = signToken(user);
    res.status(201).json({
      token,
      user: sanitizeUser(populatedUser),
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: parsed.error.errors[0].message });
    }

    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).populate('subscription.planId');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'Your account is currently deactivated.' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    res.json({
      token,
      user: sanitizeUser(user),
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-passwordHash')
      .populate('subscription.planId')
      .populate('activeResumeId');

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    res.json({ user });
  } catch (error) {
    next(error);
  }
};
