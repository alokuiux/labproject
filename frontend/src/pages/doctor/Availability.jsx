import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import { Icon, PageHead, Skeletons, useToast } from '../../components/ui.jsx';
import { DAY_NAMES, fmtHM, timeOptions } from '../../utils/date.js';

const OPTIONS = timeOptions();

export default function Availability() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState({ weekday: 0, start_time: '10:00', end_time: '13:00' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get('/availability').then((d) => setRows(d.availability)).catch((e) => toast.error(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  const add = async (e) => {
    e.preventDefault();
    setError('');
    if (form.start_time >= form.end_time) return setError('Start time must be before end time.');
    setBusy(true);
    try {
      await api.post('/availability', { ...form, weekday: Number(form.weekday) });
      toast.success(`Added ${DAY_NAMES[form.weekday]} ${fmtHM(form.start_time)} – ${fmtHM(form.end_time)}.`);
      load();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  const remove = async (id) => {
    try { await api.del(`/availability/${id}`); toast.success('Block removed.'); load(); } catch (e) { toast.error(e.message); }
  };

  const slotsIn = (b) => {
    const [sh, sm] = b.start_time.split(':').map(Number); const [eh, em] = b.end_time.split(':').map(Number);
    return Math.floor(((eh * 60 + em) - (sh * 60 + sm)) / 30);
  };

  return (
    <>
      <PageHead title="Weekly availability">Set the hours patients can book. Each block is cut into 30-minute slots automatically.</PageHead>

      <form className="card" onSubmit={add} style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>Add hours</h2>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="row">
          <div className="field"><label htmlFor="d">Day</label>
            <select id="d" className="input" value={form.weekday} onChange={(e) => setForm({ ...form, weekday: e.target.value })}>
              {DAY_NAMES.map((n, i) => <option key={n} value={i}>{n}</option>)}
            </select></div>
          <div className="field"><label htmlFor="s">From</label>
            <select id="s" className="input" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })}>
              {OPTIONS.map((t) => <option key={t} value={t}>{fmtHM(t)}</option>)}
            </select></div>
          <div className="field"><label htmlFor="e">To</label>
            <select id="e" className="input" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })}>
              {OPTIONS.map((t) => <option key={t} value={t}>{fmtHM(t)}</option>)}
            </select></div>
        </div>
        <button className="btn btn-primary" disabled={busy}><Icon name="plus" size={18} />{busy ? 'Adding…' : 'Add hours'}</button>
      </form>

      {!rows ? <Skeletons n={2} /> : (
        <div className="week">
          {DAY_NAMES.map((name, day) => {
            const blocks = rows.filter((r) => r.weekday === day);
            return (
              <div className="week-col" key={name}>
                <h4>{name}</h4>
                {blocks.length === 0 && <p className="small muted">Off</p>}
                {blocks.map((b) => (
                  <div className="block" key={b.id}>
                    <span>{fmtHM(b.start_time)} – {fmtHM(b.end_time)}<br /><small className="muted">{slotsIn(b)} slots</small></span>
                    <button className="icon-btn" onClick={() => remove(b.id)} aria-label={`Remove ${name} ${b.start_time}`}><Icon name="trash" size={18} /></button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
