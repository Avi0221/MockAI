import express from 'express';
import {
  uploadResume,
  getMyResumes,
  activateResume,
  deleteResume,
} from '../controllers/resumeController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';
import { uploadResumeMiddleware } from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.use(protect, authorizeRoles('student', 'admin'));

router.post('/upload', uploadResumeMiddleware, uploadResume);
router.get('/', getMyResumes);
router.patch('/:id/activate', activateResume);
router.delete('/:id', deleteResume);

export default router;
