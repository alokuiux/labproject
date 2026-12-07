import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { PageHead, Skeletons, StatusBadge } from '../../components/ui.jsx';
import { fmtShortDate, fmtTime } from '../../utils/date.js';

export default function AdminOverview() {
  const [stats, setStats] = useState(null);
  const [recent, setRecent] = useState(null);
  const [doctorStats, setDoctorStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/appointments?status=booked'),
      api.get('/admin/doctor-stats')
    ]).then(([s, a, ds]) => {
      setStats(s.stats);
      setRecent(a.appointments.slice(0, 6));
      setDoctorStats(ds.doctors);
    })
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="form-error">{error}</div>;
  return (
    <>
      <PageHead title="Clinic overview">A snapshot of today and what is booked ahead.</PageHead>
      {!stats ? <Skeletons /> : (
        <div className="stats">
          <div className="stat hot"><b>{stats.today}</b><span>Visits today</span></div>
          <div className="stat"><b>{stats.upcoming}</b><span>Upcoming booked</span></div>
          <div className="stat"><b>{stats.doctors}</b><span>Doctors</span></div>
          <div className="stat"><b>{stats.patients}</b><span>Patients</span></div>
          <div className="stat"><b>{stats.completed}</b><span>Completed</span></div>
          <div className="stat"><b>{stats.cancelled}</b><span>Cancelled</span></div>
        </div>
      )}
      <div className="card">
        <div className="card-head"><h2>Doctor statistics</h2><span className="small muted">No-show percentage</span></div>
        {!doctorStats ? <Skeletons n={3} /> : (
          <div className="table-wrap" style={{ border: 0 }}>
            <table>
              <thead><tr><th>Doctor</th><th>Specialty</th><th>Total appointments</th><th>No-show</th><th>No-show %</th></tr></thead>
              <tbody>{doctorStats.map((d) => (
                <tr key={d.id}>
                  <td><b>{d.doctor_name}</b></td>
                  <td>{d.specialty}</td>
                  <td>{d.total_appointments}</td>
                  <td>{d.no_show_count}</td>
                  <td>{Number(d.no_show_percentage || 0).toFixed(1)}%</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card">
        <div className="card-head"><h2>Booked appointments</h2><Link className="btn btn-ghost btn-sm" to="/admin/appointments">See all</Link></div>
        {!recent ? <Skeletons n={3} /> : recent.length === 0 ? <p className="muted">No booked appointments yet.</p> : (
          <div className="table-wrap" style={{ border: 0 }}>
            <table>
              <thead><tr><th>When</th><th>Patient</th><th>Doctor</th><th>Status</th></tr></thead>
              <tbody>{recent.map((a) => (
                <tr key={a.id}><td>{fmtShortDate(a.start_at)}, {fmtTime(a.start_at)}</td><td>{a.patient_name}</td><td>{a.doctor_name}</td><td><StatusBadge status={a.status} /></td></tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
