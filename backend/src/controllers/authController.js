const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { signToken, loadUser } = require('../middleware/auth');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const passwordProblem = (pw) => {
  if (typeof pw !== 'string' || pw.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password must contain at least one letter and one number.';
  return null;
};

// F1 - patient self-registration
exports.register = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const phone = String(req.body.phone || '').trim() || null;
  const { password } = req.body;

  if (name.length < 2) throw new HttpError(400, 'Please enter your full name.');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
  const pwErr = passwordProblem(password);
  if (pwErr) throw new HttpError(400, pwErr);

  const hash = await bcrypt.hash(password, 10);
  try {
    const [r] = await pool.query(
      `INSERT INTO users (name, email, password_hash, role, phone) VALUES (?, ?, ?, 'patient', ?)`,
      [name, email, hash, phone]
    );
    const user = await loadUser(r.insertId);
    res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'An account with this email already exists.', 'EMAIL_TAKEN');
    throw err;
  }
});

// F1 - login (all roles)
exports.login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const password = String(req.body.password || '');
  const requestedRole = String(req.body.role || '').trim().toLowerCase();

  if (!['patient', 'doctor', 'admin'].includes(requestedRole)) {
    throw new HttpError(400, 'Please choose Patient, Doctor or Admin.', 'ROLE_REQUIRED');
  }

  const [rows] = await pool.query(
    'SELECT id, password_hash, role FROM users WHERE email = ? LIMIT 1',
    [email]
  );
  const account = rows[0];
  const passwordOk = account && (await bcrypt.compare(password, account.password_hash));
  const roleOk = account && account.role === requestedRole;

  if (!passwordOk || !roleOk) {
    throw new HttpError(401, 'Email, password or selected role is incorrect.', 'BAD_CREDENTIALS');
  }

  const user = await loadUser(account.id);
  res.json({ token: signToken(user), user });
});

exports.me = asyncHandler(async (req, res) => res.json({ user: req.user }));

// F2 - first-login password change (also usable any time by any user)
exports.changePassword = asyncHandler(async (req, res) => {
  const { current_password, new_password } = req.body;
  const [rows] = await pool.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!(await bcrypt.compare(String(current_password || ''), rows[0].password_hash))) {
    throw new HttpError(400, 'Your current password is incorrect.', 'BAD_CURRENT_PASSWORD');
  }
  const pwErr = passwordProblem(new_password);
  if (pwErr) throw new HttpError(400, pwErr);
  if (new_password === current_password) throw new HttpError(400, 'Choose a new password that is different from the temporary one.');

  const hash = await bcrypt.hash(new_password, 10);
  await pool.query('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [hash, req.user.id]);
  const user = await loadUser(req.user.id);
  res.json({ token: signToken(user), user });
});

exports.passwordProblem = passwordProblem;
