const ApiError = require('../utils/ApiError');

// Usage: router.post('/', protect, authorize('admin'), handler)
const authorize = (...allowedRoles) => (req, res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized());
  }
  if (!allowedRoles.includes(req.user.role)) {
    return next(ApiError.forbidden(`Access denied: requires role ${allowedRoles.join(' or ')}`));
  }
  return next();
};

module.exports = { authorize };
