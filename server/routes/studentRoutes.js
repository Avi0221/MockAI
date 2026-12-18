import express from 'express';
import { getStudentDashboard, getActiveDomains } from '../controllers/studentController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/domains', getActiveDomains);
router.get('/dashboard', protect, authorizeRoles('student', 'admin'), getStudentDashboard);

export default router;
