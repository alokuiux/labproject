import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import PublicNav from '../components/PublicNav.jsx';
import DoctorBooker from '../components/Booking.jsx';
import WeeklyHours from '../components/WeeklyHours.jsx';
import { Avatar, Skeletons } from '../components/ui.jsx';

// Public doctor profile: details, weekly hours and the live slot picker.
export default function DoctorProfile() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { setData(null); api.get(`/doctors/${id}`).then(setData).catch((e) => setError(e.message)); }, [id]);

  return (
    <div className="page-public view">
      <PublicNav />
      <div className="container">
        <Link to="/doctors" className="link-back">‹ All doctors</Link>
        {error ? <div className="form-error">{error}</div> : !data ? <Skeletons n={3} /> : (
          <div className="stack">
            <div className="card profile-head">
              <Avatar name={data.doctor.name} large />
              <div style={{ flex: 1, minWidth: 220 }}>
                <h1 style={{ fontSize: '1.9rem' }}>{data.doctor.name}</h1>
                <p style={{ margin: '.3rem 0 .5rem' }}><span className="tag">{data.doctor.specialty}</span></p>
                <p className="muted">{data.doctor.bio || 'Available for consultation by appointment.'}</p>
              </div>
            </div>
            <div className="card">
              <h2 style={{ marginBottom: '1rem' }}>Weekly hours</h2>
              <WeeklyHours hours={data.hours} />
            </div>
            <div className="card">
              <h2 style={{ marginBottom: '1rem' }}>Book an appointment</h2>
              {data.hours.length === 0
                ? <p className="muted">{data.doctor.name} has not published any hours yet. Please check back soon.</p>
                : <DoctorBooker doctor={data.doctor} />}
            </div>
          </div>
        )}
      </div>
      <p className="foot">Clinic Care</p>
    </div>
  );
}
