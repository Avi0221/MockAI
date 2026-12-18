import express from 'express';
import {
  getPublicPlansAndConfig,
  createOrder,
  verifyPayment,
  getPaymentHistory,
} from '../controllers/paymentController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/plans', getPublicPlansAndConfig);
router.post('/payments/create-order', protect, authorizeRoles('student', 'admin'), createOrder);
router.post('/payments/verify', protect, authorizeRoles('student', 'admin'), verifyPayment);
router.get('/payments/history', protect, authorizeRoles('student', 'admin'), getPaymentHistory);

export default router;
