const express = require('express');
const router = express.Router();
const {
  getStudentProfile,
  updateStudentProfile,
  getOpportunities,
  createOpportunity,
  submitApplication,
  getMyApplications,
  retractApplication,
  handshake,
  getOrgApplications,
  getOrgOpportunities,
  getAcceptedApplications,
  updateOrgProfile,
  getOrgProfile
} = require('../controllers/application.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.get('/student/profile', authenticate, getStudentProfile);
router.put('/student/profile', authenticate, updateStudentProfile);
router.get('/opportunities', authenticate, getOpportunities);
router.post('/opportunities', authenticate, authorize('ORG_REP'), createOpportunity);
router.post('/applications', authenticate, authorize('STUDENT'), submitApplication);
router.get('/applications/my', authenticate, authorize('STUDENT'), getMyApplications);
router.put('/applications/:id/retract', authenticate, authorize('STUDENT'), retractApplication);
router.post('/applications/:id/handshake', authenticate, handshake);
router.get('/applications/org', authenticate, authorize('ORG_REP'), getOrgApplications);
router.get('/opportunities/org', authenticate, authorize('ORG_REP'), getOrgOpportunities);
router.get('/applications/accepted', authenticate, authorize('CAREER_STAFF'), getAcceptedApplications);

router.get('/org/profile', authenticate, authorize('ORG_REP'), getOrgProfile);
router.put('/org/profile', authenticate, authorize('ORG_REP'), updateOrgProfile);

module.exports = router;

