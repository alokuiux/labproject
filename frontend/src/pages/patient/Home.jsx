import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { Empty, PageHead, Skeletons } from '../../components/ui.jsx';
import AppointmentRow from '../../components/AppointmentRow.jsx';

export default function PatientHome() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { api.get('/appointments/mine').then(setData).catch((e) => setError(e.message)); }, []);

  if (error) return <div className="form-error">{error}</div>;
  const list = data?.appointments || [];
  const upcoming = list.filter((a) => a.is_upcoming).sort((a, b) => a.start_at.localeCompare(b.start_at));
  const completed = list.filter((a) => a.status === 'completed').length;
  const cancelled = list.filter((a) => a.status === 'cancelled').length;

  return (
    <>
      <PageHead title={`Hello, ${user.name.split(' ')[0]}`}>Here is what is coming up.</PageHead>
      {!data ? <Skeletons /> : (
        <>
          <div className="stats">
            <div className="stat hot"><b>{upcoming.length}/{data.limit}</b><span>Upcoming visits</span></div>
            <div className="stat"><b>{completed}</b><span>Completed</span></div>
            <div className="stat"><b>{cancelled}</b><span>Cancelled</span></div>
          </div>
          <div className="card">
            <div className="card-head"><h2>Upcoming visits</h2><Link className="btn btn-primary btn-sm" to="/patient/book">Book a visit</Link></div>
            {upcoming.length === 0
              ? <Empty title="Nothing booked yet"><p>Pick a doctor and a free slot — it takes under a minute.</p></Empty>
              : upcoming.map((a) => <AppointmentRow key={a.id} a={a} />)}
          </div>
        </>
      )}
    </>
  );
}
