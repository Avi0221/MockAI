import mongoose from 'mongoose';

const subscriptionPlanSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    durationDays: {
      type: Number,
      required: true,
      min: 1,
    },
    interviewCredits: {
      type: Number,
      required: true,
      min: 1,
    },
    allowedDurations: {
      type: [Number],
      default: [15],
    },
    features: [{ type: String, trim: true }],
    isActive: {
      type: Boolean,
      default: true,
    },
    isDefaultFreeTrial: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const SubscriptionPlan = mongoose.model('SubscriptionPlan', subscriptionPlanSchema);
export default SubscriptionPlan;
