import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import PublicNav from '../components/PublicNav.jsx';
import DoctorCard from '../components/DoctorCard.jsx';
import { Empty, Skeletons } from '../components/ui.jsx';

// Public page: anyone can browse the clinic's doctors without an account.
export default function Doctors() {
  const [doctors, setDoctors] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [spec, setSpec] = useState('All');

  useEffect(() => { api.get('/doctors').then((d) => setDoctors(d.doctors)).catch((e) => setError(e.message)); }, []);

  const specialties = useMemo(() => ['All', ...new Set((doctors || []).map((d) => d.specialty))], [doctors]);
  const shown = (doctors || []).filter((d) =>
    (spec === 'All' || d.specialty === spec) && `${d.name} ${d.specialty}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="page-public view">
      <PublicNav />
      <div className="container">
        <h1 style={{ marginBottom: '.4rem' }}>Our doctors</h1>
        <p className="muted" style={{ marginBottom: '1.5rem' }}>Choose a doctor to see their profile, working days and free 30-minute slots.</p>
        <div className="filter-row">
          <input className="input" placeholder="Search by name or specialty" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search doctors" />
          <div className="chips" style={{ marginTop: 0 }}>
            {specialties.map((s) => <button key={s} type="button" className="chip" style={s === spec ? { background: 'var(--teal)', color: '#fff', borderColor: 'var(--teal)' } : undefined} onClick={() => setSpec(s)}>{s}</button>)}
          </div>
        </div>
        {error ? <div className="form-error">{error}</div> : !doctors ? <Skeletons n={3} /> : shown.length === 0 ? (
          <Empty title="No doctors found"><p>{doctors.length === 0 ? 'The clinic has not added any doctors yet.' : 'Try a different search.'}</p></Empty>
        ) : <div className="doc-grid">{shown.map((d, i) => <DoctorCard key={d.id} d={d} index={i} />)}</div>}
      </div>
      <p className="foot">Clinic Care</p>
    </div>
  );
}
