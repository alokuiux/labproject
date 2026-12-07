/**
 * AUTH MIDDLEWARE  -  the ONLY place that decides "who is the current user".
 *
 *  AUTH_MODE=stub  -> shared-skeleton mode. No login needed: the current user is the id in the
 *                     `x-user-id` header, or STUB_USER_ID from .env (1 = the seeded admin).
 *  AUTH_MODE=jwt   -> real login. Reads `Authorization: Bearer <token>` (default).
 *
 * Switching from the stub to real login is therefore a one-line change in .env.
 */
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const config = require('../config');
const HttpError = require('../utils/HttpError');

async function loadUser(id) {
  const [rows] = await pool.query(
    `SELECT u.id, u.name, u.email, u.role, u.phone, u.must_change_password,
            d.id AS doctor_id, d.specialty
       FROM users u LEFT JOIN doctors d ON d.user_id = u.id
      WHERE u.id = ?`,
    [id]
  );
  const u = rows[0];
  if (!u) return null;
  return { ...u, must_change_password: !!u.must_change_password };
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { expiresIn: config.jwtExpiresIn });
}

/** allowPasswordChange: let a doctor with a temporary password reach the change-password routes. */
const authenticate = ({ allowPasswordChange = false } = {}) => async (req, res, next) => {
  try {
    let userId;
    if (config.authMode === 'stub') {
      userId = req.header('x-user-id') || config.stubUserId;
    } else {
      const header = req.header('authorization') || '';
      const token = header.startsWith('Bearer ') ? header.slice(7) : null;
      if (!token) throw new HttpError(401, 'Please sign in to continue.', 'UNAUTHENTICATED');
      try {
        userId = jwt.verify(token, config.jwtSecret).sub;
      } catch {
        throw new HttpError(401, 'Your session has expired. Please sign in again.', 'UNAUTHENTICATED');
      }
    }
    const user = userId ? await loadUser(userId) : null;
    if (!user) throw new HttpError(401, 'Account not found. Please sign in again.', 'UNAUTHENTICATED');

    // F2: a doctor on a temporary password may not use any other page until it is changed.
    if (user.must_change_password && !allowPasswordChange) {
      throw new HttpError(403, 'Please change your temporary password before continuing.', 'PASSWORD_CHANGE_REQUIRED');
    }
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

/** Public routes: if a valid token is sent we know who is looking, otherwise the visitor is a guest. */
const optionalAuth = async (req, res, next) => {
  try {
    const header = req.header('authorization') || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (token) {
      try {
        const user = await loadUser(jwt.verify(token, config.jwtSecret).sub);
        if (user) req.user = user;
      } catch { /* expired / invalid token -> treat as guest */ }
    }
    next();
  } catch (err) {
    next(err);
  }
};

const requireRole = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new HttpError(403, 'You do not have access to this action.', 'FORBIDDEN'));
  }
  next();
};

module.exports = { authenticate, optionalAuth, requireRole, signToken, loadUser };
