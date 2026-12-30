const ApiError = require('../utils/ApiError');

/**
 * Restricts route access to users matching one of the allowed roles.
 */
function authorize(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied. Required role: ${allowedRoles.join(' or ')}.`)
      );
    }
    return next();
  };
}

module.exports = authorize;
