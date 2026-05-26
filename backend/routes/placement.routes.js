const express = require('express');
const router = express.Router();
const {
  getPendingPlacements,
  getAllPlacements,
  reviewPlacement,
  activatePlacement,
  resubmitPlacement,
  assignSupervisors,
  closePlacement,
  getProfessors,
  assignProfSupervisor
} = require('../controllers/placement.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.get('/pending', authenticate, authorize('CAREER_STAFF'), getPendingPlacements);
router.get('/all', authenticate, getAllPlacements);
router.put('/:id/review', authenticate, authorize('CAREER_STAFF'), reviewPlacement);
router.put('/:id/activate', authenticate, authorize('CAREER_STAFF'), activatePlacement);
router.put('/:id/resubmit', authenticate, authorize('STUDENT'), resubmitPlacement);
router.put('/:id/assign-supervisors', authenticate, authorize('CAREER_STAFF'), assignSupervisors);
router.put('/:id/close', authenticate, authorize('CAREER_STAFF', 'ACAD_SUPERVISOR'), closePlacement);
router.get('/professors', authenticate, authorize('CAREER_STAFF'), getProfessors);
router.post('/:id/invite-prof-supervisor', authenticate, authorize('ORG_REP', 'CAREER_STAFF'), assignProfSupervisor);

module.exports = router;

