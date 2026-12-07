import { DAY_NAMES, fmtHM } from '../utils/date.js';

export default function WeeklyHours({ hours }) {
  return (
    <div className="hours-grid">
      {DAY_NAMES.map((name, day) => {
        const blocks = (hours || []).filter((h) => h.weekday === day);
        return (
          <div key={name} className={`hours-day ${blocks.length ? '' : 'off'}`}>
            <b>{name}</b>
            {blocks.length ? blocks.map((b) => <span key={b.id}>{fmtHM(b.start_time)} – {fmtHM(b.end_time)}</span>) : <span>Off</span>}
          </div>
        );
      })}
    </div>
  );
}
