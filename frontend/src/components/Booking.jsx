import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { Empty, Modal, Skeletons, useToast } from './ui.jsx';
import { DAY_SHORT, addDays, dateFromISO, fmtHM, fmtLongDate, fmtTime, toISODate } from '../utils/date.js';

const DAYS_AHEAD = 21;

/**
 * Date strip + 30-minute slots + confirmation for ONE doctor.
 * Works for guests (tapping a slot sends them to sign in and brings them back),
 * for patients (books), and read-only for doctors / admins.
 */
export default function DoctorBooker({ doctor, onBooked }) {
  const toast = useToast();
  const { user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const isPatient = user?.role === 'patient';

  // start on the first day this doctor actually works (not an off day)
  const [date, setDate] = useState(() => {
    for (let i = 0; i < DAYS_AHEAD; i++) { const d = addDays(new Date(), i); if (doctor.weekdays.includes(d.getDay())) return toISODate(d); }
    return toISODate(new Date());
  });
  const [sheet, setSheet] = useState(null);
  const [loading, setLoading] = useState(false);
  const [pick, setPick] = useState(null);
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [mine, setMine] = useState({ upcoming_count: 0, limit: 2 });

  const days = useMemo(() => Array.from({ length: DAYS_AHEAD }, (_, i) => addDays(new Date(), i)), []);

  const loadMine = useCallback(() => {
    if (isPatient) api.get('/appointments/mine').then(setMine).catch(() => {});
  }, [isPatient]);
  useEffect(() => { loadMine(); }, [loadMine]);

  const loadSlots = useCallback(() => {
    setLoading(true);
    api.get(`/doctors/${doctor.id}/slots?date=${date}`).then(setSheet).catch((e) => toast.error(e.message)).finally(() => setLoading(false));
  }, [doctor.id, date, toast]);
  useEffect(() => { setSheet(null); loadSlots(); }, [loadSlots]);

  const atLimit = isPatient && mine.upcoming_count >= mine.limit;

  const groups = useMemo(() => {
    const g = { Morning: [], Afternoon: [], Evening: [] };
    (sheet?.slots || []).forEach((s) => { const h = Number(s.time.slice(0, 2)); (h < 12 ? g.Morning : h < 17 ? g.Afternoon : g.Evening).push(s); });
    return Object.entries(g).filter(([, v]) => v.length);
  }, [sheet]);

  const choose = (slot) => {
    if (!user) {
      toast.success('Please sign in as a patient to book this slot.');
      return nav('/login', { state: { from: loc.pathname } });
    }
    if (!isPatient) return toast.error('Only patient accounts can book appointments.');
    setPick(slot);
  };

  const confirm = async () => {
    setBusy(true);
    try {
      await api.post('/appointments', { doctor_id: doctor.id, start_at: pick.start_at, notes });
      toast.success(`Booked with ${doctor.name} at ${fmtTime(pick.start_at)}.`);
      setPick(null); setNotes('');
      onBooked?.();
    } catch (e) { toast.error(e.message); setPick(null); } finally { setBusy(false); }
    loadSlots(); loadMine();
  };

  return (
    <>
      {isPatient && (
        <div className="limit-bar" style={{ marginBottom: '1rem' }} title="You can hold at most 2 upcoming appointments">
          {Array.from({ length: mine.limit }, (_, i) => <i key={i} className={i < mine.upcoming_count ? 'on' : ''} />)}
          <span>{mine.upcoming_count} of {mine.limit} upcoming visits used</span>
        </div>
      )}
      {atLimit && <div className="form-error">You already have {mine.limit} upcoming visits, which is the maximum. Cancel one in “My visits” to book another.</div>}
      {user && !isPatient && <div className="notice">You are signed in as {user.role === 'admin' ? 'an administrator' : 'a doctor'}, so slots are view-only. Patients can book from here.</div>}
      {!user && <div className="notice">Anyone can look at the free slots. You will be asked to sign in or create a patient account when you pick one.</div>}

      <div className="days" role="listbox" aria-label="Choose a date">
        {days.map((d) => {
          const iso = toISODate(d);
          const works = doctor.weekdays.includes(d.getDay());
          return (
            <button key={iso} type="button" role="option" aria-selected={iso === date} className={`day ${iso === date ? 'on' : ''} ${works ? '' : 'none'}`} onClick={() => setDate(iso)}>
              <small>{DAY_SHORT[d.getDay()]}</small><b>{d.getDate()}</b><i title={works ? 'Doctor works this day' : ''} />
            </button>
          );
        })}
      </div>

      <h3 style={{ margin: '.6rem 0 .8rem' }}>{fmtLongDate(`${date} 00:00`)}</h3>
      <div className="legend"><span>Free</span><span className="b">Booked</span>{isPatient && <span className="m">Your visit</span>}</div>

      {loading && !sheet ? <Skeletons n={2} /> : !sheet || sheet.slots.length === 0 ? (
        <Empty title="No slots on this day"><p>{doctor.name} does not see patients on {DAY_SHORT[dateFromISO(date).getDay()]}days. Days with a dot are open.</p></Empty>
      ) : groups.map(([label, slots]) => (
        <div className="slot-group" key={label}>
          <h4>{label}</h4>
          <div className="slots">
            {slots.map((s) => (
              <button
                key={s.start_at} type="button"
                className={`slot ${s.status === 'booked' ? (s.is_mine ? 'mine' : 'booked') : s.status}`}
                disabled={s.status !== 'free' || atLimit}
                onClick={() => choose(s)}
                title={s.status === 'booked' ? (s.is_mine ? 'Your visit' : 'Already booked') : s.status === 'past' ? 'This time has passed' : 'Free'}
              >{fmtHM(s.time)}{s.is_mine && <small>yours</small>}</button>
            ))}
          </div>
        </div>
      ))}

      {pick && (
        <Modal title="Confirm your visit" onClose={() => setPick(null)}>
          <div className="summary"><b>{doctor.name} · {doctor.specialty}</b><span>{fmtLongDate(pick.start_at)}</span><span>{fmtTime(pick.start_at)} – {fmtHM(pick.end_time)} (30 minutes)</span></div>
          <div className="field"><label htmlFor="notes">Reason for visit <span className="muted">(optional)</span></label>
            <textarea id="notes" className="input" maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="For example: follow-up on blood pressure" /></div>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setPick(null)}>Back</button>
            <button className="btn btn-primary" disabled={busy} onClick={confirm}>{busy ? 'Booking…' : 'Confirm booking'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
