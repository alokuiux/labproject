import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext.jsx';
import { AuthSide } from './Login.jsx';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [f, setF] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (f.password.length < 8 || !/[A-Za-z]/.test(f.password) || !/\d/.test(f.password)) {
      return setError('Password needs at least 8 characters, with a letter and a number.');
    }
    setBusy(true);
    try { { const u = await register(f); nav(loc.state?.from || homeFor(u), { replace: true }); }; } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap view">
      <AuthSide />
      <div className="auth-form">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h1>Create your account</h1>
          <p className="muted" style={{ marginBottom: '1.5rem' }}>Patients only. Doctors are added by the clinic admin.</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <div className="field"><label htmlFor="n">Full name</label><input id="n" className="input" autoComplete="name" value={f.name} onChange={set('name')} required /></div>
          <div className="field"><label htmlFor="e">Email</label><input id="e" className="input" type="email" inputMode="email" autoComplete="email" value={f.email} onChange={set('email')} required /></div>
          <div className="field"><label htmlFor="p">Phone <span className="muted">(optional)</span></label><input id="p" className="input" type="tel" inputMode="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} /></div>
          <div className="field"><label htmlFor="pw">Password</label><input id="pw" className="input" type="password" autoComplete="new-password" value={f.password} onChange={set('password')} required /><span className="hint">At least 8 characters, with a letter and a number.</span></div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Creating account…' : 'Create account'}</button>
          <p className="muted small center" style={{ marginTop: '1rem' }}>Already registered? <Link to="/login">Sign in</Link></p>
        </form>
      </div>
    </div>
  );
}
