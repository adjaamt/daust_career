const jwt = require('jsonwebtoken');

const authenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: true,
      message: 'Authorization token missing or malformed. Expected Bearer <token>',
      code: 'AUTH_TOKEN_MISSING',
    });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { user_id, email, role, profile_id }
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: true,
        message: 'Session expired. Please log in again.',
        code: 'AUTH_TOKEN_EXPIRED',
      });
    }
    return res.status(401).json({
      error: true,
      message: 'Invalid authorization token.',
      code: 'AUTH_TOKEN_INVALID',
    });
  }
};

const authorize = (...allowedRoles) => {
  const flatRoles = allowedRoles.flat();
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: true,
        message: 'Unauthenticated request.',
        code: 'AUTH_UNAUTHENTICATED',
      });
    }
    if (!flatRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: true,
        message: `Access denied. Requires role: ${flatRoles.join(', ')}.`,
        code: 'AUTH_INSUFFICIENT_ROLE',
      });
    }
    next();
  };
};

module.exports = { authenticate, authorize };
