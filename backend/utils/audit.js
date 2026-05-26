const { AuditLog } = require('../models');

const logAudit = async (req, action, details) => {
  try {
    await AuditLog.create({
      action,
      details,
      performed_by: req.user.user_id,
      performed_by_email: req.user.email,
      timestamp: new Date()
    });
    console.log(`📜 [AUDIT TRACE] ${action} performed by ${req.user.email}`);
  } catch (err) {
    console.error('❌ [AUDIT FAILED] Failed to commit audit trail record:', err);
  }
};

module.exports = { logAudit };
