import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { Empty, Modal, PageHead, Skeletons, useToast } from '../../components/ui.jsx';
import AppointmentRow from '../../components/AppointmentRow.jsx';
import { fmtLongDate, fmtTime } from '../../utils/date.js';

export default function MyAppointments() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('upcoming');
  const [target, setTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get('/appointments/mine').then(setData).catch((e) => toast.error(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  const confirmCancel = async () => {
    setBusy(true);
    try {
      await api.patch(`/appointments/${target.id}/cancel`);
      toast.success('Appointment cancelled. The slot is free again.');
      setTarget(null);
    } catch (e) { toast.error(e.message); setTarget(null); } finally { setBusy(false); }
    load();
  };

  const all = data?.appointments || [];
  const groups = {
    upcoming: all.filter((a) => a.is_upcoming).sort((a, b) => a.start_at.localeCompare(b.start_at)),
    past: all.filter((a) => !a.is_upcoming && (a.status === 'completed' || a.status === 'no_show' || a.status === 'booked')),
    cancelled: all.filter((a) => a.status === 'cancelled'),
  };
  const shown = groups[tab];

  return (
    <>
      <PageHead title="My visits">Cancel online up to 2 hours before a visit starts.</PageHead>
      <div className="tabs" role="tablist">
        {[['upcoming', 'Upcoming'], ['past', 'Past'], ['cancelled', 'Cancelled']].map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l} ({groups[k].length})</button>
        ))}
      </div>
      <div className="card">
        {!data ? <Skeletons /> : shown.length === 0 ? (
          <Empty title={tab === 'upcoming' ? 'No upcoming visits' : `No ${tab} visits`}>
            {tab === 'upcoming' && <Link className="btn btn-primary btn-sm" to="/patient/book">Book a visit</Link>}
          </Empty>
        ) : shown.map((a) => <AppointmentRow key={a.id} a={a} onCancel={setTarget} />)}
      </div>

      {target && (
        <Modal title="Cancel this visit?" onClose={() => setTarget(null)}>
          <div className="summary"><b>{target.doctor_name}</b><span>{fmtLongDate(target.start_at)} at {fmtTime(target.start_at)}</span></div>
          <p className="muted small">The slot becomes available to other patients straight away.</p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setTarget(null)}>Keep visit</button>
            <button className="btn btn-danger" disabled={busy} onClick={confirmCancel}>{busy ? 'Cancelling…' : 'Cancel visit'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
