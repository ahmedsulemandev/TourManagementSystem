import jwt from 'jsonwebtoken';
import db from '../config/db.js';
import { getBearerToken } from '../utils/auth.js';

export const SUPPORTED_ROLES = Object.freeze(['Admin', 'Staff', 'Customer']);

export const authenticate = async (req, res, next) => {
  const token = getBearerToken(req.headers.authorization);
  if (!token) return res.status(401).json({ success: false, message: 'Authentication required' });

  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    if (!claims.sub || !SUPPORTED_ROLES.includes(claims.role)) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }

    const [rows] = await db.execute(
      'SELECT UserID, Email, Role, IsActive FROM `User` WHERE UserID = ? LIMIT 1',
      [claims.sub]
    );
    const user = rows[0];
    if (!user || !user.IsActive) {
      return res.status(401).json({ success: false, message: 'Account is inactive or unavailable' });
    }
    if (user.Role !== claims.role) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }

    req.user = { userId: user.UserID, email: user.Email, role: user.Role };
    return next();
  } catch (error) {
    if (['JsonWebTokenError', 'TokenExpiredError', 'NotBeforeError'].includes(error.name)) {
      return res.status(401).json({ success: false, message: 'Invalid or expired token' });
    }
    return next(error);
  }
};

export const authorizeRoles = (...allowedRoles) => {
  if (allowedRoles.length === 0 || allowedRoles.some((role) => !SUPPORTED_ROLES.includes(role))) {
    throw new TypeError(`authorizeRoles requires one or more supported roles: ${SUPPORTED_ROLES.join(', ')}.`);
  }

  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentication required' });
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'You do not have permission to access this resource' });
    }
    return next();
  };
};
