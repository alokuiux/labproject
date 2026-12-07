import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../context/AuthContext.jsx';
import { Spinner } from '../components/ui.jsx';
import { AuthSide } from './Login.jsx';

// F2 - a doctor with a temporary password lands here and cannot reach any other page until done.
export default function ChangePassword() {
  const { user, loading, changePassword, logout } = useAuth();
  const nav = useNavigate();
  const [cur, setCur] = useState('');
  const [next, setNext] = useState('');
  const [again, setAgain] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  const forced = user.must_change_password;

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (next !== again) return setError('The new passwords do not match.');
    setBusy(true);
    try { nav(homeFor(await changePassword(cur, next)), { replace: true }); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };

  return (
    <div className="auth-wrap view">
      <AuthSide />
      <div className="auth-form">
        <form className="auth-card" onSubmit={submit}>
          <h1>{forced ? 'Set your own password' : 'Change password'}</h1>
          <p className="muted" style={{ marginBottom: '1.5rem' }}>
            {forced ? `Hi ${user.name}, you signed in with a temporary password. Choose a new one to continue.` : 'Pick a new password for your account.'}
          </p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <div className="field"><label htmlFor="c">{forced ? 'Temporary password' : 'Current password'}</label><input id="c" className="input" type="password" autoComplete="current-password" value={cur} onChange={(e) => setCur(e.target.value)} required /></div>
          <div className="field"><label htmlFor="n">New password</label><input id="n" className="input" type="password" autoComplete="new-password" value={next} onChange={(e) => setNext(e.target.value)} required /><span className="hint">At least 8 characters, with a letter and a number.</span></div>
          <div className="field"><label htmlFor="a">Repeat new password</label><input id="a" className="input" type="password" autoComplete="new-password" value={again} onChange={(e) => setAgain(e.target.value)} required /></div>
          <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'Saving…' : 'Save new password'}</button>
          {forced && <p className="center small" style={{ marginTop: '1rem' }}><button type="button" className="chip" onClick={logout}>Sign out</button></p>}
        </form>
      </div>
    </div>
  );
}
