import { dayNum, fmtLongDate, fmtTime, monthShort } from '../utils/date.js';
import { StatusBadge } from './ui.jsx';

export default function AppointmentRow({ a, onCancel }) {
  const dim = a.status !== 'booked';
  return (
    <div className="appt">
      <div className={`date-chip ${dim ? 'dim' : ''}`}><small>{monthShort(a.start_at)}</small><b>{dayNum(a.start_at)}</b></div>
      <div>
        <h3>{a.doctor_name} <StatusBadge status={a.status} /></h3>
        <p className="muted small">{a.specialty} · {fmtLongDate(a.start_at)}</p>
        <p className="small"><b>{fmtTime(a.start_at)}</b> – 30 minutes{a.notes ? ` · ${a.notes}` : ''}</p>
        {a.doctor_notes && <p className="small" style={{ marginTop: '.3rem' }}><b>Doctor’s note:</b> {a.doctor_notes}</p>}
      </div>
      {onCancel && a.is_upcoming && (
        <div className="appt-actions">
          <button className="btn btn-danger btn-sm" disabled={!a.can_cancel} onClick={() => onCancel(a)}>Cancel visit</button>
          {!a.can_cancel && <span className="small muted">Too late to cancel online (under 2 hours).</span>}
        </div>
      )}
    </div>
  );
}
