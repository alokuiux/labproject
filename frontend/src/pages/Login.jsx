import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext.jsx';

const DEMOS = [
  ['Admin', 'admin@clinic.test', 'Admin@123', 'admin'],
  ['Patient', 'patient1@clinic.test', 'Patient@123', 'patient'],
  ['Doctor', 'dr.farhana@clinic.test', 'Doctor@123', 'doctor'],
  ['New doctor', 'dr.sabrina@clinic.test', 'Doctor@123', 'doctor'],
];

export function AuthSide() {
  return (
    <div className="auth-side">
      <Link to="/" className="brand" aria-label="Clinic Care home"><img className="auth-logo" src="/logo-full.png" alt="Clinic Care" /></Link>
      <div>
        <h2>Thirty minutes with the right doctor, booked in under one.</h2>
        <p style={{ marginTop: '.8rem' }}>Free slots update live, so what you see is what you can book.</p>
      </div>
      <span className="small">© Clinic Care</span>
    </div>
  );
}

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [role, setRole] = useState('patient');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      const user = await login(email, password, role);
      nav(user.role === 'patient' && loc.state?.from ? loc.state.from : homeFor(user), { replace: true });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap view">
      <AuthSide />
      <div className="auth-form">
        <form className="auth-card" onSubmit={submit} noValidate>
          <h1>Welcome back</h1>
          <p className="muted" style={{ marginBottom: '1.5rem' }}>Sign in to manage your appointments.</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <div className="field">
            <label htmlFor="role">Sign in as</label>
            <select id="role" className="input" value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="patient">Patient</option>
              <option value="doctor">Doctor</option>
              <option value="admin">Admin</option>
            </select>
            <span className="hint">Your selected role must match your account.</span>
          </div>
          <div className="field"><label htmlFor="email">Email</label>
            <input id="email" className="input" type="email" autoComplete="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div className="field"><label htmlFor="pw">Password</label>
            <input id="pw" className="input" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
          <p className="muted small center" style={{ marginTop: '1rem' }}>New patient? <Link to="/register">Create an account</Link></p>

          <p className="muted small center" style={{ marginTop: '.6rem' }}><Link to="/doctors">Browse our doctors without signing in</Link></p>

          <div className="demo">
            <span className="small muted"><b>Demo accounts</b> (after running the seed script) — tap to fill:</span>
            <div className="chips">
              {DEMOS.map(([label, e, p, r]) => (
                <button type="button" key={label} className="chip"
                  onClick={() => { setRole(r); setEmail(e); setPassword(p); }}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
