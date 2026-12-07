const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { passwordProblem } = require('./authController');
const { toSqlDate, toSqlDateTime, addDays } = require('../utils/time');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// F2 - admin creates a doctor account with a temporary password
exports.createDoctor = asyncHandler(async (req, res) => {
  const name = String(req.body.name || '').trim();
  const email = String(req.body.email || '').trim().toLowerCase();
  const specialty = String(req.body.specialty || '').trim();
  const phone = String(req.body.phone || '').trim() || null;
  const bio = String(req.body.bio || '').trim().slice(0, 500) || null;
  const { temp_password } = req.body;

  if (name.length < 2) throw new HttpError(400, 'Please enter the doctor\'s full name.');
  if (!EMAIL_RE.test(email)) throw new HttpError(400, 'Please enter a valid email address.');
  if (!specialty) throw new HttpError(400, 'Please enter a specialty.');
  const pwErr = passwordProblem(temp_password);
  if (pwErr) throw new HttpError(400, `Temporary password: ${pwErr}`);

  const hash = await bcrypt.hash(temp_password, 10);
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [u] = await conn.query(
      `INSERT INTO users (name, email, password_hash, role, phone, must_change_password) VALUES (?, ?, ?, 'doctor', ?, 1)`,
      [name, email, hash, phone]
    );
    const [d] = await conn.query('INSERT INTO doctors (user_id, specialty, bio) VALUES (?, ?, ?)', [u.insertId, specialty, bio]);
    await conn.commit();
    res.status(201).json({ doctor: { id: d.insertId, user_id: u.insertId, name, email, phone, specialty, bio, must_change_password: true } });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'An account with this email already exists.', 'EMAIL_TAKEN');
    throw err;
  } finally {
    conn.release();
  }
});

exports.listDoctors = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT d.id, d.user_id, u.name, u.email, u.phone, d.specialty, d.bio, u.must_change_password, u.created_at,
            (SELECT COUNT(*) FROM availability a WHERE a.doctor_id = d.id) AS availability_blocks,
            (SELECT COUNT(*) FROM appointments x WHERE x.doctor_id = d.id AND x.status = 'booked' AND x.start_at > ?) AS upcoming_count
       FROM doctors d JOIN users u ON u.id = d.user_id
      ORDER BY u.name`,
    [toSqlDateTime(new Date())]
  );
  res.json({ doctors: rows.map((r) => ({ ...r, must_change_password: !!r.must_change_password })) });
});

// Admin: one doctor's profile with every appointment booked with them
exports.doctorProfile = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[doc]] = await pool.query(
    `SELECT d.id, d.user_id, u.name, u.email, u.phone, d.specialty, d.bio, u.must_change_password
       FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.id = ?`, [id]);
  if (!doc) throw new HttpError(404, 'Doctor not found.');
  const [hours] = await pool.query(
    `SELECT id, weekday, TIME_FORMAT(start_time,'%H:%i') AS start_time, TIME_FORMAT(end_time,'%H:%i') AS end_time
       FROM availability WHERE doctor_id = ? ORDER BY weekday, start_time`, [id]);
  const [appointments] = await pool.query(
    `SELECT a.id, a.start_at, a.status, a.notes, a.doctor_notes, p.name AS patient_name, p.phone AS patient_phone, p.email AS patient_email
       FROM appointments a JOIN users p ON p.id = a.patient_id
      WHERE a.doctor_id = ? ORDER BY a.start_at DESC LIMIT 300`, [id]);
  res.json({ doctor: { ...doc, must_change_password: !!doc.must_change_password }, hours, appointments });
});

// Admin: remove a doctor (blocked while patients still hold upcoming bookings)
exports.removeDoctor = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[doc]] = await pool.query('SELECT id, user_id FROM doctors WHERE id = ?', [id]);
  if (!doc) throw new HttpError(404, 'Doctor not found.');
  const [[{ n }]] = await pool.query(
    `SELECT COUNT(*) AS n FROM appointments WHERE doctor_id = ? AND status = 'booked' AND start_at > ?`, [id, toSqlDateTime(new Date())]);
  if (n) throw new HttpError(409, `This doctor still has ${n} upcoming booked appointment${n === 1 ? '' : 's'}. They must be completed or cancelled first.`, 'HAS_BOOKINGS');
  // deleting the user cascades to doctors -> availability -> appointments
  await pool.query('DELETE FROM users WHERE id = ?', [doc.user_id]);
  res.json({ ok: true });
});

exports.stats = asyncHandler(async (req, res) => {
  const now = new Date();
  const today = toSqlDate(now);
  const [[c]] = await pool.query(
    `SELECT
       (SELECT COUNT(*) FROM users WHERE role='patient') AS patients,
       (SELECT COUNT(*) FROM doctors) AS doctors,
       (SELECT COUNT(*) FROM appointments WHERE status='booked' AND start_at > ?) AS upcoming,
       (SELECT COUNT(*) FROM appointments WHERE status='booked' AND start_at >= ? AND start_at < ?) AS today,
       (SELECT COUNT(*) FROM appointments WHERE status='cancelled') AS cancelled,
       (SELECT COUNT(*) FROM appointments WHERE status='completed') AS completed`,
    [toSqlDateTime(now), `${today} 00:00:00`, `${addDays(today, 1)} 00:00:00`]
  );
  res.json({ stats: c });
});

exports.doctorStats = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT d.id, u.name AS doctor_name, d.specialty,
            COUNT(a.id) AS total_appointments,
            COALESCE(SUM(CASE WHEN a.status = 'no_show' THEN 1 ELSE 0 END), 0) AS no_show_count,
            ROUND(
              CASE WHEN COUNT(a.id) = 0 THEN 0
                   ELSE (SUM(CASE WHEN a.status = 'no_show' THEN 1 ELSE 0 END) / COUNT(a.id)) * 100
              END, 1
            ) AS no_show_percentage
       FROM doctors d
       JOIN users u ON u.id = d.user_id
       LEFT JOIN appointments a ON a.doctor_id = d.id
      GROUP BY d.id, u.name, d.specialty
      ORDER BY u.name`
  );
  res.json({ doctors: rows });
});

exports.listAppointments = asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  if (['booked', 'cancelled', 'completed', 'no_show'].includes(req.query.status)) { where.push('a.status = ?'); params.push(req.query.status); }
  if (/^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '')) {
    where.push('a.start_at >= ? AND a.start_at < ?');
    params.push(`${req.query.date} 00:00:00`, `${addDays(req.query.date, 1)} 00:00:00`);
  }
  const [rows] = await pool.query(
    `SELECT a.id, a.start_at, a.status, a.notes, p.name AS patient_name, p.email AS patient_email,
            du.name AS doctor_name, d.specialty
       FROM appointments a
       JOIN users p ON p.id = a.patient_id
       JOIN doctors d ON d.id = a.doctor_id
       JOIN users du ON du.id = d.user_id
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY a.start_at DESC LIMIT 200`,
    params
  );
  res.json({ appointments: rows });
});
