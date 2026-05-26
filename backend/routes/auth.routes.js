const express = require('express');
const router = express.Router();
const { login, logout, registerDaust, register, verifyEmail, acceptInvite, forgotPassword, resetPassword } = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.post('/login', login);
router.post('/logout', logout);
router.post('/register-daust', registerDaust);
router.post('/register', authenticate, authorize('CAREER_STAFF'), register);
router.post('/verify-email', verifyEmail);
router.post('/accept-invite', acceptInvite);

router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

router.get('/debug/mail-logs', (req, res) => {
  const { getMailLogs } = require('../utils/email');
  return res.status(200).json({ error: false, data: getMailLogs() });
});

module.exports = router;

