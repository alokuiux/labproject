import { useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Empty, PageHead, Skeletons, StatusBadge } from '../../components/ui.jsx';
import { fmtShortDate, fmtTime } from '../../utils/date.js';

export default function AdminAppointments() {
  const [status, setStatus] = useState('');
  const [date, setDate] = useState('');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setRows(null);
    const q = new URLSearchParams();
    if (status) q.set('status', status);
    if (date) q.set('date', date);
    api.get(`/admin/appointments?${q}`).then((d) => setRows(d.appointments)).catch((e) => setError(e.message));
  }, [status, date]);

  return (
    <>
      <PageHead title="All appointments">Latest 200, newest first.</PageHead>
      <div className="flex flex-wrap" style={{ marginBottom: '1rem' }}>
        <select className="input" style={{ width: 'auto' }} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">Any status</option><option value="booked">Booked</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option><option value="no_show">No-show</option>
        </select>
        <input className="input" type="date" style={{ width: 'auto' }} value={date} onChange={(e) => setDate(e.target.value)} aria-label="Filter by date" />
        {(status || date) && <button className="btn btn-ghost btn-sm" onClick={() => { setStatus(''); setDate(''); }}>Clear filters</button>}
      </div>
      {error && <div className="form-error">{error}</div>}
      {!rows ? <Skeletons n={4} /> : rows.length === 0 ? <div className="card"><Empty title="No appointments match" /></div> : (
        <div className="table-wrap">
          <table>
            <thead><tr><th>When</th><th>Patient</th><th>Doctor</th><th>Reason</th><th>Status</th></tr></thead>
            <tbody>{rows.map((a) => (
              <tr key={a.id}>
                <td>{fmtShortDate(a.start_at)}, {fmtTime(a.start_at)}</td>
                <td>{a.patient_name}<div className="small muted">{a.patient_email}</div></td>
                <td>{a.doctor_name}<div className="small muted">{a.specialty}</div></td>
                <td className="small">{a.notes || '—'}</td>
                <td><StatusBadge status={a.status} /></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </>
  );
}
