const pool = require('../config/db');
const config = require('../config');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');
const { canCancel, sliceBlock } = require('../utils/rules');
const { toSqlDateTime, toSqlDate, parseSql, normaliseDateTime, isValidDateStr, weekdayOf, addDays, timeToMinutes } = require('../utils/time');

const withFlags = (a, now = new Date()) => {
  const start = parseSql(a.start_at);
  return {
    ...a,
    is_upcoming: a.status === 'booked' && start > now,
    can_cancel: a.status === 'booked' && canCancel(start, now),
  };
};

// F5 - book a free slot
exports.book = asyncHandler(async (req, res) => {
  const doctorId = Number(req.body.doctor_id);
  const startAt = normaliseDateTime(req.body.start_at);
  const notes = String(req.body.notes || '').trim().slice(0, 500) || null;
  if (!doctorId || !startAt) throw new HttpError(400, 'Please choose a doctor and a time slot.');

  const now = new Date();
  if (parseSql(startAt) <= now) throw new HttpError(400, 'That time has already passed. Please pick a future slot.', 'PAST_SLOT');

  const [[doc]] = await pool.query('SELECT id FROM doctors WHERE id = ?', [doctorId]);
  if (!doc) throw new HttpError(404, 'Doctor not found.');

  // The requested time must be a real slot generated from this doctor's weekly availability
  const date = startAt.slice(0, 10);
  const [blocks] = await pool.query(
    `SELECT TIME_FORMAT(start_time,'%H:%i') AS start_time, TIME_FORMAT(end_time,'%H:%i') AS end_time
       FROM availability WHERE doctor_id = ? AND weekday = ?`, [doctorId, weekdayOf(date)]);
  const wanted = timeToMinutes(startAt.slice(11, 16));
  const isRealSlot = blocks.some((b) => sliceBlock(b).some((s) => s.startMin === wanted));
  if (!isRealSlot) throw new HttpError(400, 'The doctor is not available at that time.', 'NOT_A_SLOT');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    // Lock the patient's row so two quick clicks cannot both slip under the limit of 2.
    await conn.query('SELECT id FROM users WHERE id = ? FOR UPDATE', [req.user.id]);

    const [[{ n }]] = await conn.query(
      `SELECT COUNT(*) AS n FROM appointments WHERE patient_id = ? AND status = 'booked' AND start_at > ?`,
      [req.user.id, toSqlDateTime(now)]
    );
    if (n >= config.rules.maxUpcomingPerPatient) {
      throw new HttpError(409, `You already have ${config.rules.maxUpcomingPerPatient} upcoming appointments. Cancel one to book another.`, 'LIMIT_REACHED');
    }
    const [[same]] = await conn.query(
      `SELECT COUNT(*) AS n FROM appointments WHERE patient_id = ? AND status = 'booked' AND start_at = ?`,
      [req.user.id, startAt]
    );
    if (same.n) throw new HttpError(409, 'You already have an appointment at that time.', 'DOUBLE_BOOKED');

    const [r] = await conn.query(
      `INSERT INTO appointments
       (patient_id, doctor_id, start_at, status, notes, active_slot)
       VALUES (?, ?, ?, 'booked', ?, ?)`,
      [req.user.id, doctorId, startAt, notes, startAt]
    );
    await conn.commit();
    res.status(201).json({ appointment: { id: r.insertId, doctor_id: doctorId, start_at: startAt, status: 'booked', notes } });
  } catch (err) {
    await conn.rollback();
    // The UNIQUE(doctor_id, active_slot) key stops two patients taking the same slot.
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Someone just booked that slot. Please choose another.', 'SLOT_TAKEN');
    throw err;
  } finally {
    conn.release();
  }
});

// Patient: my appointments
exports.mine = asyncHandler(async (req, res) => {
  const [rows] = await pool.query(
    `SELECT a.id, a.start_at, a.status, a.notes, a.doctor_notes, a.doctor_id, u.name AS doctor_name, d.specialty
       FROM appointments a JOIN doctors d ON d.id = a.doctor_id JOIN users u ON u.id = d.user_id
      WHERE a.patient_id = ? ORDER BY a.start_at DESC`,
    [req.user.id]
  );
  const now = new Date();
  const appointments = rows.map((r) => withFlags(r, now));
  res.json({
    appointments,
    upcoming_count: appointments.filter((a) => a.is_upcoming).length,
    limit: config.rules.maxUpcomingPerPatient,
  });
});

// F6 - cancel (only when the visit starts in more than 2 hours)
exports.cancel = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[appt]] = await pool.query('SELECT id, patient_id, start_at, status FROM appointments WHERE id = ?', [id]);
  if (!appt || appt.patient_id !== req.user.id) throw new HttpError(404, 'Appointment not found.');
  if (appt.status !== 'booked') throw new HttpError(409, 'This appointment is not active, so it cannot be cancelled.');
  if (!canCancel(parseSql(appt.start_at))) {
    throw new HttpError(400, `Appointments can only be cancelled more than ${config.rules.cancelMinHours} hours before they start.`, 'TOO_LATE');
  }
  // cancellation sets active_slot = NULL, so the slot becomes available again
  await pool.query(
    `UPDATE appointments SET status = 'cancelled', active_slot = NULL, cancelled_at = ? WHERE id = ? AND status = 'booked'`,
    [toSqlDateTime(new Date()), id]
  );
  res.json({ ok: true });
});

// Doctor: all of MY appointments for the profile page (scope = upcoming | past | all)
exports.doctorList = asyncHandler(async (req, res) => {
  const scope = ['upcoming', 'past', 'all'].includes(req.query.scope) ? req.query.scope : 'upcoming';
  const now = toSqlDateTime(new Date());
  const where = ['a.doctor_id = ?'];
  const params = [req.user.doctor_id];
  if (scope === 'upcoming') { where.push(`a.status = 'booked' AND a.start_at > ?`); params.push(now); }
  if (scope === 'past') { where.push(`(a.status <> 'booked' OR a.start_at <= ?)`); params.push(now); }
  const [rows] = await pool.query(
    `SELECT a.id, a.start_at, a.status, a.notes, a.doctor_notes, p.name AS patient_name, p.phone AS patient_phone, p.email AS patient_email
       FROM appointments a JOIN users p ON p.id = a.patient_id
      WHERE ${where.join(' AND ')}
      ORDER BY a.start_at ${scope === 'upcoming' ? 'ASC' : 'DESC'} LIMIT 300`,
    params
  );
  res.json({ scope, appointments: rows });
});

// Doctor: my day
exports.doctorDay = asyncHandler(async (req, res) => {
  const date = req.query.date && isValidDateStr(req.query.date) ? req.query.date : toSqlDate(new Date());
  const [rows] = await pool.query(
    `SELECT a.id, a.start_at, a.status, a.notes, a.doctor_notes, p.name AS patient_name, p.phone AS patient_phone, p.email AS patient_email
       FROM appointments a JOIN users p ON p.id = a.patient_id
      WHERE a.doctor_id = ? AND a.start_at >= ? AND a.start_at < ? AND a.status <> 'cancelled'
      ORDER BY a.start_at`,
    [req.user.doctor_id, `${date} 00:00:00`, `${addDays(date, 1)} 00:00:00`]
  );
  res.json({ date, appointments: rows });
});

// Doctor: mark completed / no-show and keep visit notes
exports.updateStatus = asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  const [[appt]] = await pool.query('SELECT id, doctor_id, start_at, status FROM appointments WHERE id = ?', [id]);
  if (!appt || appt.doctor_id !== req.user.doctor_id) throw new HttpError(404, 'Appointment not found.');
  if (appt.status === 'cancelled') throw new HttpError(409, 'This appointment was cancelled.');

  const { status } = req.body;
  const notes = req.body.doctor_notes === undefined ? undefined : String(req.body.doctor_notes).trim().slice(0, 1000) || null;
  const sets = [];
  const params = [];
  if (status !== undefined) {
    if (!['booked', 'completed', 'no_show'].includes(status)) {
      throw new HttpError(400, 'Status must be booked, completed or no_show.');
    }
    if (status !== 'booked' && parseSql(appt.start_at) > new Date()) {
      throw new HttpError(400, 'You can only mark a visit after its start time.');
    }
    sets.push('status = ?');
    params.push(status);
    // Database-level slot lock: NULL means the slot is available again.
    sets.push('active_slot = ?');
    params.push(status === 'booked' ? appt.start_at : null);
  }
  if (notes !== undefined) { sets.push('doctor_notes = ?'); params.push(notes); }
  if (!sets.length) throw new HttpError(400, 'Nothing to update.');

  try {
    await pool.query(`UPDATE appointments SET ${sets.join(', ')} WHERE id = ?`, [...params, id]);
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Another patient already holds that slot.');
    throw err;
  }
  res.json({ ok: true });
});
