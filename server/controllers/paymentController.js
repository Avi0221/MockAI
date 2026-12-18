import SubscriptionPlan from '../models/SubscriptionPlan.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';
import PlatformConfig from '../models/PlatformConfig.js';
import {
  createPaymentOrder,
  verifyPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../services/paymentService.js';

const activatePlanForTransaction = async (transactionId, paymentId) => {
  // Atomically mark transaction paid only once so concurrent verify + webhook cannot double-credit
  const paidTx = await Transaction.findOneAndUpdate(
    { _id: transactionId, status: { $ne: 'paid' } },
    {
      $set: {
        status: 'paid',
        gatewayPaymentId: paymentId,
      },
    },
    { new: true }
  );

  if (!paidTx) {
    return { alreadyPaid: true, transaction: await Transaction.findById(transactionId) };
  }

  const plan = await SubscriptionPlan.findById(paidTx.planId);
  if (!plan) {
    throw new Error('Associated subscription plan not found.');
  }

  const user = await User.findById(paidTx.userId);
  if (!user) {
    throw new Error('Transaction user not found.');
  }

  const currentCredits = user.subscription?.interviewsRemaining || 0;
  const baseDate =
    user.subscription?.expiresAt && new Date(user.subscription.expiresAt) > new Date()
      ? new Date(user.subscription.expiresAt)
      : new Date();

  user.subscription = {
    planId: plan._id,
    status: 'active',
    interviewsRemaining: currentCredits + plan.interviewCredits,
    expiresAt: new Date(baseDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1000),
  };
  await user.save();

  return { alreadyPaid: false, transaction: paidTx };
};

export const getPublicPlansAndConfig = async (_req, res, next) => {
  try {
    const [plans, config] = await Promise.all([
      SubscriptionPlan.find({ isActive: true }).sort({ price: 1 }),
      PlatformConfig.findOne(),
    ]);

    res.json({
      plans,
      platformConfig: config || {
        heroTitle: 'Master Your Next Technical Interview with Realistic AI Practice',
        heroSubtitle:
          'Practice resume-tailored or domain-specific interviews in English or Hindi with live voice interaction and structured evaluation reports.',
        aboutText:
          'MockAI helps candidates practice realistic technical and behavioral interviews with adaptive AI questioning and privacy-first browser proctoring.',
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createOrder = async (req, res, next) => {
  try {
    const { planId } = req.body;
    if (!planId) {
      return res.status(400).json({ message: 'planId is required.' });
    }

    const plan = await SubscriptionPlan.findOne({ _id: planId, isActive: true });
    if (!plan) {
      return res.status(404).json({ message: 'Subscription plan not found or inactive.' });
    }

    if (plan.price === 0) {
      return res.status(400).json({ message: 'Free Trial plan cannot be purchased via checkout.' });
    }

    const order = await createPaymentOrder({ plan, user: req.user });

    const transaction = await Transaction.create({
      userId: req.user._id,
      planId: plan._id,
      amount: order.amount,
      currency: order.currency,
      gateway: order.gateway,
      gatewayOrderId: order.gatewayOrderId,
      status: 'created',
    });

    res.status(201).json({
      transactionId: transaction._id,
      order,
      plan,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const { transactionId, gatewayOrderId, gatewayPaymentId, signature } = req.body;

    const transaction = await Transaction.findOne({
      _id: transactionId,
      userId: req.user._id,
    });

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found.' });
    }

    if (transaction.status === 'paid') {
      const user = await User.findById(req.user._id)
        .select('-passwordHash')
        .populate('subscription.planId');
      return res.json({ message: 'Payment already verified.', transaction, user });
    }

    const orderIdToVerify = gatewayOrderId || transaction.gatewayOrderId;
    const resolvedPaymentId = gatewayPaymentId || `pay_test_${Date.now()}`;
    const isValid = await verifyPaymentSignature({
      gateway: transaction.gateway,
      gatewayOrderId: orderIdToVerify,
      gatewayPaymentId: resolvedPaymentId,
      signature: signature || '',
    });

    if (!isValid) {
      transaction.status = 'failed';
      await transaction.save();
      return res.status(400).json({ message: 'Payment signature verification failed.' });
    }

    const { transaction: updatedTx } = await activatePlanForTransaction(
      transaction._id,
      resolvedPaymentId
    );

    const updatedUser = await User.findById(req.user._id)
      .select('-passwordHash')
      .populate('subscription.planId');

    res.json({
      message: 'Subscription activated successfully.',
      transaction: updatedTx,
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

export const handleRazorpayWebhook = async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const rawBody = req.body;

    if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
      return res.status(400).json({ message: 'Invalid Razorpay webhook signature.' });
    }

    const event = JSON.parse(rawBody.toString('utf8'));
    const eventName = event?.event;

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const paymentEntity = event?.payload?.payment?.entity;
      const orderEntity = event?.payload?.order?.entity;
      const orderId = paymentEntity?.order_id || orderEntity?.id;
      const paymentId = paymentEntity?.id || `wh_pay_${Date.now()}`;

      if (orderId) {
        const transaction = await Transaction.findOne({ gatewayOrderId: orderId });
        if (transaction) {
          await activatePlanForTransaction(transaction._id, paymentId);
        }
      }
    } else if (eventName === 'payment.failed') {
      const orderId = event?.payload?.payment?.entity?.order_id;
      if (orderId) {
        await Transaction.updateOne(
          { gatewayOrderId: orderId, status: 'created' },
          { $set: { status: 'failed' } }
        );
      }
    }

    res.json({ received: true });
  } catch (error) {
    next(error);
  }
};

export const getPaymentHistory = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ userId: req.user._id })
      .populate('planId', 'name price currency interviewCredits durationDays')
      .sort({ createdAt: -1 });

    res.json({ transactions });
  } catch (error) {
    next(error);
  }
};
