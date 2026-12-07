import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Empty, Icon, Modal, PageHead, Skeletons, StatusBadge, useToast } from '../../components/ui.jsx';
import { addDays, dateFromISO, fmtHM, fmtLongDate, fmtTime, toISODate } from '../../utils/date.js';

// Doctor's day: the generated 30-minute slots with the booked patients placed on them.
export default function DoctorDay() {
  const toast = useToast();
  const [date, setDate] = useState(toISODate(new Date()));
  const [slots, setSlots] = useState(null);
  const [appts, setAppts] = useState([]);
  const [noteFor, setNoteFor] = useState(null);
  const [noteText, setNoteText] = useState('');
  const [doctorId, setDoctorId] = useState(null);

  useEffect(() => { api.get('/auth/me').then((d) => setDoctorId(d.user.doctor_id)).catch(() => {}); }, []);

  const load = useCallback(async () => {
    if (!doctorId) return;
    try {
      const [s, a] = await Promise.all([api.get(`/doctors/${doctorId}/slots?date=${date}`), api.get(`/appointments/doctor/day?date=${date}`)]);
      setSlots(s.slots); setAppts(a.appointments);
    } catch (e) { toast.error(e.message); }
  }, [doctorId, date, toast]);
  useEffect(() => { setSlots(null); load(); }, [load]);

  const shift = (n) => setDate(toISODate(addDays(dateFromISO(date), n)));
  const update = async (id, body, okMsg) => {
    try { await api.patch(`/appointments/${id}/status`, body); toast.success(okMsg); load(); } catch (e) { toast.error(e.message); }
  };

  const byStart = new Map(appts.map((a) => [a.start_at.slice(0, 16), a]));
  const slotKeys = new Set((slots || []).map((s) => s.start_at.slice(0, 16)));
  const extras = appts.filter((a) => !slotKeys.has(a.start_at.slice(0, 16)));
  const count = (st) => appts.filter((a) => a.status === st).length;
  const isToday = date === toISODate(new Date());

  const Card = ({ a }) => (
    <div className={`tl-booked ${a.status}`}>
      <div className="flex spread flex-wrap">
        <div><b>{a.patient_name}</b> <StatusBadge status={a.status} /><div className="small muted">{a.patient_phone || a.patient_email}</div></div>
      </div>
      {a.notes && <p className="small"><b>Reason:</b> {a.notes}</p>}
      {a.doctor_notes && <p className="small"><b>Your note:</b> {a.doctor_notes}</p>}
      <div className="flex flex-wrap">
        {a.status === 'booked' && <>
          <button className="btn btn-primary btn-sm" onClick={() => update(a.id, { status: 'completed' }, 'Marked as completed.')}><Icon name="check" size={16} />Completed</button>
          <button className="btn btn-ghost btn-sm" onClick={() => update(a.id, { status: 'no_show' }, 'Marked as no-show.')}>No-show</button>
        </>}
        {(a.status === 'completed' || a.status === 'no_show') && <button className="btn btn-ghost btn-sm" onClick={() => update(a.id, { status: 'booked' }, 'Reopened.')}>Reopen</button>}
        <button className="btn btn-ghost btn-sm" onClick={() => { setNoteFor(a); setNoteText(a.doctor_notes || ''); }}><Icon name="note" size={16} />{a.doctor_notes ? 'Edit note' : 'Add note'}</button>
      </div>
    </div>
  );

  return (
    <>
      <PageHead title="My day">Your booked patients on top of your open slots.</PageHead>
      <div className="flex flex-wrap" style={{ marginBottom: '1rem' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => shift(-1)} aria-label="Previous day">‹</button>
        <input className="input" type="date" style={{ width: 'auto' }} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} aria-label="Pick a date" />
        <button className="btn btn-ghost btn-sm" onClick={() => shift(1)} aria-label="Next day">›</button>
        {!isToday && <button className="btn btn-ghost btn-sm" onClick={() => setDate(toISODate(new Date()))}>Today</button>}
      </div>
      <h2 style={{ marginBottom: '1rem' }}>{fmtLongDate(`${date} 00:00`)}</h2>

      <div className="stats">
        <div className="stat hot"><b>{count('booked')}</b><span>Waiting / booked</span></div>
        <div className="stat"><b>{count('completed')}</b><span>Completed</span></div>
        <div className="stat"><b>{count('no_show')}</b><span>No-shows</span></div>
        <div className="stat"><b>{(slots || []).filter((s) => s.status === 'free').length}</b><span>Free slots left</span></div>
      </div>

      <div className="card">
        {!slots ? <Skeletons n={4} /> : slots.length === 0 && extras.length === 0 ? (
          <Empty title="Nothing scheduled"><p>No availability is set for this weekday. Add hours under Availability.</p></Empty>
        ) : (
          <div className="timeline">
            {slots.map((s) => {
              const a = byStart.get(s.start_at.slice(0, 16));
              return (
                <div className="tl-row" key={s.start_at}>
                  <div className="tl-time">{fmtHM(s.time)}</div>
                  {a ? <Card a={a} /> : <div className="tl-free">{s.status === 'past' ? 'Passed, no booking' : 'Free'}</div>}
                </div>
              );
            })}
            {extras.map((a) => (
              <div className="tl-row" key={a.id}><div className="tl-time">{fmtTime(a.start_at)}</div><Card a={a} /></div>
            ))}
          </div>
        )}
      </div>

      {noteFor && (
        <Modal title={`Visit note · ${noteFor.patient_name}`} onClose={() => setNoteFor(null)}>
          <div className="field"><label htmlFor="dn">Note (visible to the patient)</label>
            <textarea id="dn" className="input" maxLength={1000} value={noteText} onChange={(e) => setNoteText(e.target.value)} /></div>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setNoteFor(null)}>Close</button>
            <button className="btn btn-primary" onClick={async () => { await update(noteFor.id, { doctor_notes: noteText }, 'Note saved.'); setNoteFor(null); }}>Save note</button>
          </div>
        </Modal>
      )}
    </>
  );
}
