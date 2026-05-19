const express = require('express');
const router = express.Router();
const {
  submitWeeklyReport,
  getReports,
  verifyFieldReport,
  acknowledgeFacultyReport,
  submitFinalEvaluation,
  getAdminSummary
} = require('../controllers/tracking.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.post('/reports', authenticate, authorize('STUDENT'), submitWeeklyReport);
router.get('/reports', authenticate, getReports);
router.put('/reports/:id/verify', authenticate, authorize('PROF_SUPERVISOR'), verifyFieldReport);
router.put('/reports/:id/acknowledge', authenticate, authorize('ACAD_SUPERVISOR'), acknowledgeFacultyReport);
router.post('/evaluation', authenticate, authorize('PROF_SUPERVISOR'), submitFinalEvaluation);
router.get('/summary', authenticate, authorize('CAREER_STAFF'), getAdminSummary);

module.exports = router;
