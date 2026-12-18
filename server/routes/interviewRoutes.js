import express from 'express';
import {
  createInterview,
  getInterviewById,
  startInterview,
  submitAnswer,
  logMonitoringEvent,
  pauseInterview,
  resumeInterview,
  endInterview,
  getInterviewReport,
} from '../controllers/interviewController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorizeRoles('student', 'admin'));

router.post('/', createInterview);
router.get('/:id', getInterviewById);
router.post('/:id/start', startInterview);
router.post('/:id/answer', submitAnswer);
router.post('/:id/monitoring', logMonitoringEvent);
router.post('/:id/pause', pauseInterview);
router.post('/:id/resume', resumeInterview);
router.post('/:id/end', endInterview);
router.get('/:id/report', getInterviewReport);

export default router;
