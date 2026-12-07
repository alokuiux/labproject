const pool = require('../config/db');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { generateSlots } = require('../services/slotService');
const { isValidDateStr } = require('../utils/time');

// Directory of doctors (patients pick from here)
exports.list = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT d.id, u.name, d.specialty, d.bio,
            (SELECT GROUP_CONCAT(DISTINCT a.weekday ORDER BY a.weekday) FROM availability a WHERE a.doctor_id = d.id) AS weekdays
       FROM doctors d JOIN users u ON u.id = d.user_id
      ORDER BY u.name`
  );
  res.json({
    doctors: rows.map((r) => ({ ...r, weekdays: r.weekdays ? r.weekdays.split(',').map(Number) : [] })),
  });
});

// Public doctor profile: details + weekly hours (no patient information)
exports.profile = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[doc]] = await pool.query(
    `SELECT d.id, u.name, d.specialty, d.bio FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.id = ?`, [id]);
  if (!doc) throw new HttpError(404, 'Doctor not found.');
  const [hours] = await pool.query(
    `SELECT id, weekday, TIME_FORMAT(start_time,'%H:%i') AS start_time, TIME_FORMAT(end_time,'%H:%i') AS end_time
       FROM availability WHERE doctor_id = ? ORDER BY weekday, start_time`, [id]);
  const [[stat]] = await pool.query(
    `SELECT COUNT(*) AS n FROM appointments WHERE doctor_id = ? AND status = 'completed'`, [id]);
  res.json({ doctor: { ...doc, weekdays: [...new Set(hours.map((h) => h.weekday))], completed_visits: stat.n }, hours });
});

// F4 - slots for a chosen doctor and date
exports.slots = asyncHandler(async (req, res) => {
  const doctorId = Number(req.params.id);
  const { date } = req.query;
  if (!isValidDateStr(date)) throw new HttpError(400, 'Please choose a date (YYYY-MM-DD).');
  const result = await generateSlots(doctorId, date, req.user ? req.user.id : null);
  if (!result) throw new HttpError(404, 'Doctor not found.');
  res.json(result);
});
