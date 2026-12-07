import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import DoctorBooker from '../../components/Booking.jsx';
import { Avatar, Empty, PageHead, Skeletons, useToast } from '../../components/ui.jsx';
import { DAY_SHORT } from '../../utils/date.js';

const TONES = ['', 'sky', 'sun', 'coral'];

export default function Book() {
  const toast = useToast();
  const [doctors, setDoctors] = useState(null);
  const [query, setQuery] = useState('');
  const [doctor, setDoctor] = useState(null);

  useEffect(() => {
    api.get('/doctors').then((d) => { setDoctors(d.doctors); if (d.doctors[0]) setDoctor(d.doctors[0]); }).catch((e) => toast.error(e.message));
  }, [toast]);

  const filtered = (doctors || []).filter((d) => `${d.name} ${d.specialty}`.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <PageHead title="Doctors">Choose a doctor, a day and a free 30-minute slot.</PageHead>
      <div className="book-grid">
        <div className="stack">
          <input className="input" placeholder="Search doctor or specialty" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search doctors" />
          {!doctors ? <Skeletons n={3} /> : filtered.length === 0 ? <Empty title="No doctors match" /> : (
            <div className="doc-list">
              {filtered.map((d, i) => (
                <button key={d.id} type="button" className={`doc ${doctor?.id === d.id ? 'on' : ''}`} onClick={() => setDoctor(d)}>
                  <Avatar name={d.name} tone={TONES[i % TONES.length]} large />
                  <span><b>{d.name}</b><small>{d.specialty}</small><br /><small>{d.weekdays.length ? d.weekdays.map((w) => DAY_SHORT[w]).join(' · ') : 'No hours set yet'}</small></span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          {!doctor ? <Empty title="Choose a doctor to see free slots" /> : (
            <>
              <div className="flex spread flex-wrap" style={{ marginBottom: '1rem' }}>
                <div className="flex">
                  <Avatar name={doctor.name} large />
                  <div><h2 style={{ fontSize: '1.25rem' }}>{doctor.name}</h2><p className="muted small">{doctor.specialty}{doctor.bio ? ` — ${doctor.bio}` : ''}</p></div>
                </div>
                <Link className="btn btn-ghost btn-sm" to={`/doctors/${doctor.id}`}>Full profile</Link>
              </div>
              <DoctorBooker key={doctor.id} doctor={doctor} />
            </>
          )}
        </div>
      </div>
    </>
  );
}
