// Role hierarchy: admin > accountant > viewer
const ROLE_LEVELS = { admin: 3, accountant: 2, viewer: 1 };

/**
 * Require a minimum role level
 * @param {...string} roles - Allowed roles
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Unauthenticated' });
  }

  const userLevel = ROLE_LEVELS[req.user.role] || 0;
  const maxAllowed = Math.max(...roles.map(r => ROLE_LEVELS[r] || 0));

  if (userLevel < Math.min(...roles.map(r => ROLE_LEVELS[r] || 0))) {
    return res.status(403).json({
      success: false,
      message: `Access denied. Required role: ${roles.join(' or ')}`
    });
  }

  next();
};

// Convenience middlewares
const requireAdmin      = authorize('admin');
const requireAccountant = authorize('admin', 'accountant');
const requireViewer     = authorize('admin', 'accountant', 'viewer');

module.exports = { authorize, requireAdmin, requireAccountant, requireViewer };
