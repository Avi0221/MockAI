import crypto from 'crypto';
import Razorpay from 'razorpay';
import Stripe from 'stripe';

const getGateway = () => {
  const configured = (process.env.PAYMENT_GATEWAY || 'razorpay').toLowerCase();
  if (configured === 'razorpay' && process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
    return 'razorpay';
  }
  if (configured === 'stripe' && process.env.STRIPE_SECRET_KEY) {
    return 'stripe';
  }
  return 'test_sandbox';
};

export const createPaymentOrder = async ({ plan, user }) => {
  const gateway = getGateway();
  const amountSmallestUnit = Math.round(plan.price * 100);

  if (gateway === 'razorpay') {
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    const order = await razorpay.orders.create({
      amount: amountSmallestUnit,
      currency: plan.currency || 'INR',
      receipt: `rcpt_${user._id.toString().slice(-8)}_${Date.now()}`,
      notes: {
        userId: user._id.toString(),
        planId: plan._id.toString(),
      },
    });
    return {
      gateway: 'razorpay',
      gatewayOrderId: order.id,
      amount: plan.price,
      currency: plan.currency || 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
      clientSecret: null,
    };
  }

  if (gateway === 'stripe') {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const intent = await stripe.paymentIntents.create({
      amount: amountSmallestUnit,
      currency: (plan.currency || 'INR').toLowerCase(),
      metadata: {
        userId: user._id.toString(),
        planId: plan._id.toString(),
      },
    });
    return {
      gateway: 'stripe',
      gatewayOrderId: intent.id,
      amount: plan.price,
      currency: plan.currency || 'INR',
      keyId: null,
      clientSecret: intent.client_secret,
    };
  }

  // Test sandbox mode when external gateway credentials are not provided
  const sandboxOrderId = `order_test_${crypto.randomBytes(8).toString('hex')}`;
  return {
    gateway: 'test_sandbox',
    gatewayOrderId: sandboxOrderId,
    amount: plan.price,
    currency: plan.currency || 'INR',
    keyId: 'test_sandbox_mode',
    clientSecret: null,
  };
};

export const verifyPaymentSignature = async ({
  gateway,
  gatewayOrderId,
  gatewayPaymentId,
  signature,
}) => {
  if (gateway === 'razorpay') {
    if (!process.env.RAZORPAY_KEY_SECRET || !signature) {
      return false;
    }
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${gatewayOrderId}|${gatewayPaymentId}`)
      .digest('hex');

    const expectedBuf = Buffer.from(expected, 'utf8');
    const sigBuf = Buffer.from(String(signature), 'utf8');
    return expectedBuf.length === sigBuf.length && crypto.timingSafeEqual(expectedBuf, sigBuf);
  }

  if (gateway === 'stripe') {
    if (!process.env.STRIPE_SECRET_KEY) {
      return false;
    }
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const intent = await stripe.paymentIntents.retrieve(gatewayOrderId);
    return intent.status === 'succeeded';
  }

  // test_sandbox verification
  return Boolean(gatewayOrderId && gatewayOrderId.startsWith('order_test_'));
};

export const verifyRazorpayWebhookSignature = (rawBody, signature) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature || !rawBody) {
    return false;
  }
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const sigBuf = Buffer.from(String(signature), 'utf8');
  return expectedBuf.length === sigBuf.length && crypto.timingSafeEqual(expectedBuf, sigBuf);
};
