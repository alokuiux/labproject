const pool = require('../config/db');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { validateBlock, overlaps } = require('../utils/rules');
const { toSqlDateTime, timeToMinutes } = require('../utils/time');

const hhmm = (v) => String(v || '').slice(0, 5);
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

async function blocksOf(doctorId, weekday, exceptId = 0) {
  const [rows] = await pool.query(
    `SELECT id, TIME_FORMAT(start_time,'%H:%i') AS start_time, TIME_FORMAT(end_time,'%H:%i') AS end_time
       FROM availability WHERE doctor_id = ? AND weekday = ? AND id <> ?`,
    [doctorId, weekday, exceptId]
  );
  return rows;
}

// Would removing/changing this block orphan future bookings?
async function futureBookingsInside(doctorId, block) {
  const [[r]] = await pool.query(
    `SELECT COUNT(*) AS n FROM appointments
      WHERE doctor_id = ? AND status = 'booked' AND start_at > ?
        AND DAYOFWEEK(start_at) - 1 = ?
        AND TIME(start_at) >= ? AND TIME(start_at) < ?`,
    [doctorId, toSqlDateTime(new Date()), block.weekday, `${block.start_time}:00`, `${block.end_time}:00`]
  );
  return r.n;
}

// F3 - list my weekly availability
exports.listMine = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT id, weekday, TIME_FORMAT(start_time,'%H:%i') AS start_time, TIME_FORMAT(end_time,'%H:%i') AS end_time
       FROM availability WHERE doctor_id = ? ORDER BY weekday, start_time`,
    [req.user.doctor_id]
  );
  res.json({ availability: rows });
});

// F3 - add a block (start < end, no overlap on the same day)
exports.create = asyncHandler(async (req, res) => {
  const block = { weekday: Number(req.body.weekday), start_time: hhmm(req.body.start_time), end_time: hhmm(req.body.end_time) };
  const problem = validateBlock(block);
  if (problem) throw new HttpError(400, problem);

  const clash = (await blocksOf(req.user.doctor_id, block.weekday)).find((b) => overlaps(b, block));
  if (clash) throw new HttpError(409, `This overlaps your ${clash.start_time}-${clash.end_time} block on ${DAY_NAMES[block.weekday]}.`, 'OVERLAP');

  const [r] = await pool.query(
    'INSERT INTO availability (doctor_id, weekday, start_time, end_time) VALUES (?, ?, ?, ?)',
    [req.user.doctor_id, block.weekday, `${block.start_time}:00`, `${block.end_time}:00`]
  );
  res.status(201).json({ availability: { id: r.insertId, ...block } });
});

exports.update = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[existing]] = await pool.query(
    `SELECT id, weekday, TIME_FORMAT(start_time,'%H:%i') AS start_time, TIME_FORMAT(end_time,'%H:%i') AS end_time
       FROM availability WHERE id = ? AND doctor_id = ?`, [id, req.user.doctor_id]);
  if (!existing) throw new HttpError(404, 'Availability block not found.');

  const block = {
    weekday: req.body.weekday === undefined ? existing.weekday : Number(req.body.weekday),
    start_time: hhmm(req.body.start_time || existing.start_time),
    end_time: hhmm(req.body.end_time || existing.end_time),
  };
  const problem = validateBlock(block);
  if (problem) throw new HttpError(400, problem);
  const clash = (await blocksOf(req.user.doctor_id, block.weekday, id)).find((b) => overlaps(b, block));
  if (clash) throw new HttpError(409, `This overlaps your ${clash.start_time}-${clash.end_time} block on ${DAY_NAMES[block.weekday]}.`, 'OVERLAP');

  // Only the part being removed matters for existing bookings
  const shrinking = block.weekday !== existing.weekday
    || timeToMinutes(block.start_time) > timeToMinutes(existing.start_time)
    || timeToMinutes(block.end_time) < timeToMinutes(existing.end_time);
  if (shrinking && (await futureBookingsInside(req.user.doctor_id, existing))) {
    throw new HttpError(409, 'Patients have upcoming bookings in this block. Ask them to cancel, or add a new block instead.', 'HAS_BOOKINGS');
  }
  await pool.query('UPDATE availability SET weekday = ?, start_time = ?, end_time = ? WHERE id = ?',
    [block.weekday, `${block.start_time}:00`, `${block.end_time}:00`, id]);
  res.json({ availability: { id, ...block } });
});

exports.remove = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[existing]] = await pool.query(
    `SELECT id, weekday, TIME_FORMAT(start_time,'%H:%i') AS start_time, TIME_FORMAT(end_time,'%H:%i') AS end_time
       FROM availability WHERE id = ? AND doctor_id = ?`, [id, req.user.doctor_id]);
  if (!existing) throw new HttpError(404, 'Availability block not found.');
  if (await futureBookingsInside(req.user.doctor_id, existing)) {
    throw new HttpError(409, 'Patients have upcoming bookings in this block, so it cannot be removed yet.', 'HAS_BOOKINGS');
  }
  await pool.query('DELETE FROM availability WHERE id = ?', [id]);
  res.json({ ok: true });
});
