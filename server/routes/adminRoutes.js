import express from 'express';
import {
  getAnalytics,
  getAllDomains,
  createDomain,
  updateDomain,
  toggleDomain,
  getQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  getAllPlans,
  createPlan,
  updatePlan,
  getPlatformConfig,
  updatePlatformConfig,
  getUsers,
  updateUserByAdmin,
  getAdminReports,
} from '../controllers/adminController.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect, authorizeRoles('admin'));

router.get('/analytics', getAnalytics);

router.get('/domains', getAllDomains);
router.post('/domains', createDomain);
router.put('/domains/:id', updateDomain);
router.patch('/domains/:id/toggle', toggleDomain);

router.get('/questions', getQuestions);
router.post('/questions', createQuestion);
router.put('/questions/:id', updateQuestion);
router.delete('/questions/:id', deleteQuestion);

router.get('/plans', getAllPlans);
router.post('/plans', createPlan);
router.put('/plans/:id', updatePlan);

router.get('/config', getPlatformConfig);
router.put('/config', updatePlatformConfig);

router.get('/users', getUsers);
router.patch('/users/:id', updateUserByAdmin);

router.get('/reports', getAdminReports);

export default router;
