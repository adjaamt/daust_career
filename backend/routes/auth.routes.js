const express = require('express');
const router = express.Router();
const { login, logout, registerDaust, register, verifyEmail, acceptInvite } = require('../controllers/auth.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

router.post('/login', login);
router.post('/logout', logout);
router.post('/register-daust', registerDaust);
router.post('/register', authenticate, authorize('CAREER_STAFF'), register);
router.post('/verify-email', verifyEmail);
router.post('/accept-invite', acceptInvite);

module.exports = router;
