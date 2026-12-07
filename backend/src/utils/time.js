// Small, dependency-free date helpers. All values are clinic-local wall-clock times.
const pad = (n) => String(n).padStart(2, '0');

const toSqlDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toSqlDateTime = (d) => `${toSqlDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

// 'YYYY-MM-DD HH:MM:SS' or 'YYYY-MM-DDTHH:MM' -> Date (local)
function parseSql(str) {
  const [d, t = '00:00:00'] = String(str).split(/[ T]/);
  const [y, m, day] = d.split('-').map(Number);
  const [h, mi, s = 0] = t.split(':').map(Number);
  return new Date(y, m - 1, day, h, mi, s);
}

function isValidDateStr(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str || '')) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

// Accepts 'YYYY-MM-DD HH:MM[:SS]' or with 'T'. Returns normalised 'YYYY-MM-DD HH:MM:00' or null.
function normaliseDateTime(str) {
  const m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::\d{2})?$/.exec(String(str || ''));
  if (!m || !isValidDateStr(m[1])) return null;
  const h = Number(m[2]);
  const mi = Number(m[3]);
  if (h > 23 || mi > 59) return null;
  return `${m[1]} ${m[2]}:${m[3]}:00`;
}

// 'HH:MM' or 'HH:MM:SS' -> minutes since midnight (NaN if invalid)
function timeToMinutes(str) {
  const m = /^(\d{2}):(\d{2})(?::\d{2})?$/.exec(String(str || ''));
  if (!m) return NaN;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  if (h > 23 || mi > 59) return NaN;
  return h * 60 + mi;
}

const minutesToTime = (min) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

const weekdayOf = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
};

const addDays = (dateStr, n) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  return toSqlDate(new Date(y, m - 1, d + n));
};

module.exports = {
  pad, toSqlDate, toSqlDateTime, parseSql, isValidDateStr, normaliseDateTime,
  timeToMinutes, minutesToTime, weekdayOf, addDays,
};
