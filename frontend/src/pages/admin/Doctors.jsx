import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { Avatar, Empty, Icon, PageHead, Skeletons, useToast } from '../../components/ui.jsx';

const generate = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let s = '';
  const buf = new Uint32Array(8);
  crypto.getRandomValues(buf);
  buf.forEach((n) => { s += chars[n % chars.length]; });
  return `${s}7a`;   // guarantees at least one letter and one number
};

const EMPTY = { name: '', email: '', specialty: '', phone: '', bio: '', temp_password: '' };

export default function AdminDoctors() {
  const toast = useToast();
  const [list, setList] = useState(null);
  const [f, setF] = useState({ ...EMPTY, temp_password: generate() });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const load = useCallback(() => api.get('/admin/doctors').then((d) => setList(d.doctors)).catch((e) => toast.error(e.message)), [toast]);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await api.post('/admin/doctors', f);
      setCreated({ email: f.email, password: f.temp_password, name: f.name });
      toast.success('Doctor account created.');
      setF({ ...EMPTY, temp_password: generate() });
      load();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <>
      <PageHead title="Doctors">Add a doctor here and they appear on the public doctors page straight away. They must change the temporary password at first sign-in.</PageHead>
      <div className="grid-2">
        <form className="card" onSubmit={submit}>
          <h2 style={{ marginBottom: '1rem' }}>New doctor</h2>
          {error && <div className="form-error" role="alert">{error}</div>}
          {created && (
            <div className="summary" role="status">
              <b>{created.name} can now sign in</b>
              <span>Email: {created.email}</span><span>Temporary password: <b>{created.password}</b></span>
              <span className="small muted">Share this securely. It will not be shown again.</span>
            </div>
          )}
          <div className="field"><label htmlFor="dn">Full name</label><input id="dn" className="input" value={f.name} onChange={set('name')} placeholder="Dr. Jane Doe" required /></div>
          <div className="field"><label htmlFor="de">Email</label><input id="de" className="input" type="email" inputMode="email" value={f.email} onChange={set('email')} required /></div>
          <div className="row">
            <div className="field"><label htmlFor="ds">Specialty</label><input id="ds" className="input" value={f.specialty} onChange={set('specialty')} placeholder="Cardiology" required /></div>
            <div className="field"><label htmlFor="dp">Phone <span className="muted">(optional)</span></label><input id="dp" className="input" type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} /></div>
          </div>
          <div className="field"><label htmlFor="db">Short bio <span className="muted">(shown on the public profile)</span></label><textarea id="db" className="input" maxLength={500} value={f.bio} onChange={set('bio')} placeholder="Heart health, blood pressure and preventive screening." /></div>
          <div className="field"><label htmlFor="dt">Temporary password</label>
            <div className="flex"><input id="dt" className="input" value={f.temp_password} onChange={set('temp_password')} required />
              <button type="button" className="btn btn-ghost" onClick={() => setF({ ...f, temp_password: generate() })}>New</button></div>
            <span className="hint">At least 8 characters, with a letter and a number.</span></div>
          <button className="btn btn-primary btn-block" disabled={busy}><Icon name="plus" size={18} />{busy ? 'Creating…' : 'Create doctor'}</button>
        </form>

        <div className="card">
          <h2 style={{ marginBottom: '1rem' }}>All doctors ({list?.length ?? '…'})</h2>
          {!list ? <Skeletons n={3} /> : list.length === 0 ? <Empty title="No doctors yet"><p>Create the first one with the form.</p></Empty> : (
            <div className="stack">
              {list.map((d) => (
                <div className="flex" key={d.id}>
                  <Avatar name={d.name} large />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <b>{d.name}</b> {d.must_change_password && <span className="badge badge-warn">Awaiting first login</span>}
                    <div className="small muted">{d.specialty} · {d.email}</div>
                    <div className="small muted">{d.availability_blocks} availability block{d.availability_blocks === 1 ? '' : 's'} · {d.upcoming_count} upcoming appointment{d.upcoming_count === 1 ? '' : 's'}</div>
                  </div>
                  <Link className="btn btn-ghost btn-sm" to={`/admin/doctors/${d.id}`}>Profile</Link>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
