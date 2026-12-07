const pool = require('../config/db');
const { sliceBlock, SLOT } = require('../utils/rules');
const { toSqlDateTime, parseSql, minutesToTime, weekdayOf, addDays, pad } = require('../utils/time');

/**
 * F4 - build the 30-minute slots for one doctor on one date.
 * status: 'free' | 'booked' | 'past'   (is_mine = booked by the viewer)
 */
async function generateSlots(doctorId, dateStr, viewerId) {
  const [docs] = await pool.query(
    `SELECT d.id, u.name, d.specialty FROM doctors d JOIN users u ON u.id = d.user_id WHERE d.id = ?`,
    [doctorId]
  );
  if (!docs[0]) return null;

  const [blocks] = await pool.query(
    `SELECT TIME_FORMAT(start_time,'%H:%i') AS start_time, TIME_FORMAT(end_time,'%H:%i') AS end_time
       FROM availability WHERE doctor_id = ? AND weekday = ? ORDER BY start_time`,
    [doctorId, weekdayOf(dateStr)]
  );
  const [booked] = await pool.query(
    `SELECT start_at, patient_id FROM appointments
      WHERE doctor_id = ? AND status = 'booked' AND start_at >= ? AND start_at < ?`,
    [doctorId, `${dateStr} 00:00:00`, `${addDays(dateStr, 1)} 00:00:00`]
  );
  const bookedMap = new Map(booked.map((b) => [b.start_at.slice(0, 16), b.patient_id]));

  const now = new Date();
  const slots = [];
  for (const block of blocks) {
    for (const { startMin, endMin } of sliceBlock(block)) {
      const start_at = `${dateStr} ${minutesToTime(startMin)}:00`;
      const key = start_at.slice(0, 16);
      let status = 'free';
      if (bookedMap.has(key)) status = 'booked';
      else if (parseSql(start_at) <= now) status = 'past';
      slots.push({
        start_at,
        time: minutesToTime(startMin),
        end_time: minutesToTime(endMin),
        status,
        is_mine: bookedMap.get(key) === viewerId,
      });
    }
  }
  return { doctor: docs[0], date: dateStr, slot_minutes: SLOT, blocks, slots, generated_at: toSqlDateTime(now) };
}

module.exports = { generateSlots, pad };
