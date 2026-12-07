// Pure business rules (no database) - easy to unit test, used by the controllers.
const rules = require('../config/rules');
const { timeToMinutes } = require('./time');

const SLOT = rules.slotMinutes;

/** Validate one availability block. Returns an error message or null. */
function validateBlock({ weekday, start_time, end_time }) {
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) return 'Weekday must be between 0 (Sunday) and 6 (Saturday).';
  const s = timeToMinutes(start_time);
  const e = timeToMinutes(end_time);
  if (Number.isNaN(s) || Number.isNaN(e)) return 'Start and end time must look like HH:MM.';
  if (s >= e) return 'Start time must be before end time.';
  if (s % SLOT !== 0 || e % SLOT !== 0) return `Times must fall on a ${SLOT}-minute boundary (for example 10:00 or 10:30).`;
  return null;
}

/** Two blocks on the same day overlap when each starts before the other ends. */
function overlaps(a, b) {
  return timeToMinutes(a.start_time) < timeToMinutes(b.end_time) && timeToMinutes(b.start_time) < timeToMinutes(a.end_time);
}

/** Cut one block into 30-minute slots -> [{ startMin, endMin }] */
function sliceBlock(block) {
  const out = [];
  const end = timeToMinutes(block.end_time);
  for (let m = timeToMinutes(block.start_time); m + SLOT <= end; m += SLOT) out.push({ startMin: m, endMin: m + SLOT });
  return out;
}

/** Can a patient cancel? Only when the appointment starts MORE than 2 hours from now. */
function canCancel(startDate, now = new Date()) {
  return startDate.getTime() - now.getTime() > rules.cancelMinHours * 60 * 60 * 1000;
}

module.exports = { validateBlock, overlaps, sliceBlock, canCancel, SLOT };
