import { useState } from 'react';
import { Empty, StatusBadge } from './ui.jsx';
import { dayNum, fmtLongDate, fmtTime, monthShort, parseSql } from '../utils/date.js';

const isUpcoming = (a) => a.status === 'booked' && parseSql(a.start_at) > new Date();

/** Appointments of one doctor with Upcoming / Past / All tabs. Used on the doctor's own profile and on the admin's doctor page. */
export default function PatientAppointments({ appointments, actions }) {
  const [tab, setTab] = useState('upcoming');
  const list = appointments || [];
  const groups = {
    upcoming: list.filter(isUpcoming).sort((a, b) => a.start_at.localeCompare(b.start_at)),
    past: list.filter((a) => !isUpcoming(a)).sort((a, b) => b.start_at.localeCompare(a.start_at)),
    all: [...list].sort((a, b) => b.start_at.localeCompare(a.start_at)),
  };
  const shown = groups[tab];
  return (
    <>
      <div className="tabs" role="tablist">
        {[['upcoming', 'Upcoming'], ['past', 'Past'], ['all', 'All']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l} ({groups[k].length})</button>
        ))}
      </div>
      {shown.length === 0 ? <Empty title={tab === 'upcoming' ? 'No upcoming appointments' : 'Nothing here yet'}><p>Appointments patients book will appear here.</p></Empty> : shown.map((a) => (
        <div className="appt-pt" key={a.id}>
          <div className={`date-chip ${a.status !== 'booked' ? 'dim' : ''}`}><small>{monthShort(a.start_at)}</small><b>{dayNum(a.start_at)}</b></div>
          <div>
            <h3>{a.patient_name} <StatusBadge status={a.status} /></h3>
            <p className="muted small">{fmtLongDate(a.start_at)} · <b>{fmtTime(a.start_at)}</b> (30 min)</p>
            <p className="small muted">{[a.patient_phone, a.patient_email].filter(Boolean).join(' · ')}</p>
            {a.notes && <p className="small"><b>Reason:</b> {a.notes}</p>}
            {a.doctor_notes && <p className="small"><b>Doctor’s note:</b> {a.doctor_notes}</p>}
          </div>
          {actions && <div className="appt-actions">{actions(a)}</div>}
        </div>
      ))}
    </>
  );
}
