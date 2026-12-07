import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import PublicNav from '../components/PublicNav.jsx';
import DoctorCard from '../components/DoctorCard.jsx';

// A live, clickable slot sheet - the same 30-minute slots patients book.
const DEMO = [
  ['9:00', 'free'], ['9:30', 'booked'], ['10:00', 'free'],
  ['10:30', 'free'], ['11:00', 'booked'], ['11:30', 'free'],
];

function SlotSheet() {
  const [picked, setPicked] = useState(null);
  return (
    <div className="timetable" aria-label="Example slot picker">
      <div className="timetable-head">
        <span className="avatar">CC</span>
        <div><b>Pick a time</b><div className="muted small">Example · 30-minute slots</div></div>
      </div>
      <div className="slots">
        {DEMO.map(([t, s]) => (
          <button
            key={t} type="button" disabled={s === 'booked'}
            className={`slot ${s === 'booked' ? 'booked' : 'free'}`}
            style={picked === t ? { background: 'var(--teal)', color: '#fff', borderColor: 'var(--teal)' } : undefined}
            onClick={() => setPicked(t)}
          >{t}</button>
        ))}
      </div>
      <p className="note" aria-live="polite">{picked ? `${picked} is yours. 30 minutes, confirmed instantly.` : 'Tap a free slot to try it.'}</p>
    </div>
  );
}

export default function Landing() {
  const [doctors, setDoctors] = useState(null);
  useEffect(() => { api.get('/doctors').then((d) => setDoctors(d.doctors.slice(0, 3))).catch(() => setDoctors([])); }, []);

  return (
    <div className="view">
      <div className="hero">
        <PublicNav onHero />
        <div className="hero-inner">
          <div>
            <h1>Caring for you, one appointment at a time.</h1>
            <p className="lead">Browse our doctors, pick a day and take a free 30-minute slot. Change of plans? Cancel online up to two hours before the visit.</p>
            <div className="flex flex-wrap"><Link className="btn btn-light" to="/doctors">Find a doctor</Link><Link className="btn btn-ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.4)' }} to="/register">Create account</Link></div>
          </div>
          <SlotSheet />
        </div>
      </div>

      <section className="features" style={{ display: 'block' }}>
        <div className="card-head"><h2>Meet our doctors</h2><Link className="btn btn-ghost btn-sm" to="/doctors">See all doctors</Link></div>
        {doctors && doctors.length > 0 && <div className="doc-grid">{doctors.map((d, i) => <DoctorCard key={d.id} d={d} index={i} />)}</div>}
        {doctors && doctors.length === 0 && <p className="muted">Doctors will appear here once the clinic adds them.</p>}
      </section>

      <section className="features">
        <div className="feature"><h3>For patients</h3><p className="muted">See every doctor and free slot without an account. Register once to book, hold up to two upcoming visits, and cancel in a tap.</p></div>
        <div className="feature"><h3>For doctors</h3><p className="muted">Set your weekly hours once. Your profile shows every patient who booked with you, with their reason for visiting.</p></div>
        <div className="feature"><h3>For the clinic</h3><p className="muted">Admins add doctors with a temporary password and see every appointment, doctor by doctor, in one place.</p></div>
      </section>

      <div className="about-logo"><img src="/logo-full.png" alt="Clinic Care logo" /></div>
      <p className="foot">Clinic Care · works on iPad, iPhone and Android browsers</p>
    </div>
  );
}
