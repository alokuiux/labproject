// Clinic times travel as plain 'YYYY-MM-DD HH:MM:SS' strings (clinic wall-clock time).
// We never convert time zones in the browser - we only format what the server gave us.
export const pad = (n) => String(n).padStart(2, '0');
export const toISODate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export function parseSql(s) {
  const [d, t = '00:00:00'] = String(s).split(/[ T]/);
  const [y, m, day] = d.split('-').map(Number);
  const [h, mi] = t.split(':').map(Number);
  return new Date(y, m - 1, day, h, mi);
}
export const dateFromISO = (iso) => parseSql(`${iso} 00:00`);

export const fmtTime = (s) => parseSql(s).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const fmtHM = (hm) => parseSql(`2000-01-01 ${hm}`).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export const fmtLongDate = (s) => parseSql(s).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const fmtShortDate = (s) => parseSql(s).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
export const monthShort = (s) => parseSql(s).toLocaleDateString([], { month: 'short' }).toUpperCase();
export const dayNum = (s) => parseSql(s).getDate();

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const initials = (name = '') =>
  name.replace(/^Dr\.?\s+/i, '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

export const timeOptions = () => {
  const out = [];
  for (let m = 6 * 60; m <= 22 * 60; m += 30) out.push(`${pad(Math.floor(m / 60))}:${pad(m % 60)}`);
  return out;
};
