import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { useAuth } from '../../context/AuthContext.jsx';
import PatientAppointments from '../../components/PatientAppointments.jsx';
import WeeklyHours from '../../components/WeeklyHours.jsx';
import { Avatar, Icon, Skeletons, useToast } from '../../components/ui.jsx';
import { parseSql } from '../../utils/date.js';

// The doctor's own profile: details, weekly hours and every appointment patients booked with THEM.
export default function DoctorProfilePage() {
  const { user } = useAuth();
  const toast = useToast();
  const [profile, setProfile] = useState(null);
  const [appts, setAppts] = useState(null);

  const load = useCallback(async () => {
    try {
      const [p, a] = await Promise.all([api.get(`/doctors/${user.doctor_id}`), api.get('/appointments/doctor/list?scope=all')]);
      setProfile(p); setAppts(a.appointments);
    } catch (e) { toast.error(e.message); }
  }, [user.doctor_id, toast]);
  useEffect(() => { load(); }, [load]);

  const mark = async (id, status) => {
    try { await api.patch(`/appointments/${id}/status`, { status }); toast.success(status === 'completed' ? 'Marked as completed.' : 'Marked as no-show.'); load(); } catch (e) { toast.error(e.message); }
  };

  const now = new Date();
  const upcoming = (appts || []).filter((a) => a.status === 'booked' && parseSql(a.start_at) > now).length;
  const completed = (appts || []).filter((a) => a.status === 'completed').length;
  const noShow = (appts || []).filter((a) => a.status === 'no_show').length;

  return (
    <>
      <div className="card profile-head" style={{ marginBottom: '1.25rem' }}>
        <Avatar name={user.name} large />
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1 style={{ fontSize: '1.9rem' }}>{user.name}</h1>
          <p style={{ margin: '.3rem 0 .5rem' }}><span className="tag">{user.specialty}</span></p>
          <p className="muted small">{[user.email, user.phone].filter(Boolean).join(' · ')}</p>
          {profile?.doctor.bio && <p className="muted" style={{ marginTop: '.4rem' }}>{profile.doctor.bio}</p>}
        </div>
        <div className="flex flex-wrap">
          <Link className="btn btn-primary btn-sm" to="/doctor/day"><Icon name="clock" size={16} />Open my day</Link>
          <Link className="btn btn-ghost btn-sm" to="/doctor/availability"><Icon name="calendar" size={16} />Edit hours</Link>
        </div>
      </div>

      <div className="stats">
        <div className="stat hot"><b>{appts ? upcoming : '–'}</b><span>Upcoming appointments</span></div>
        <div className="stat"><b>{appts ? completed : '–'}</b><span>Completed</span></div>
        <div className="stat"><b>{appts ? noShow : '–'}</b><span>No-shows</span></div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>My appointments</h2>
        {!appts ? <Skeletons n={3} /> : (
          <PatientAppointments appointments={appts} actions={(a) => a.status === 'booked' && parseSql(a.start_at) <= new Date() && (
            <>
              <button className="btn btn-primary btn-sm" onClick={() => mark(a.id, 'completed')}><Icon name="check" size={16} />Completed</button>
              <button className="btn btn-ghost btn-sm" onClick={() => mark(a.id, 'no_show')}>No-show</button>
            </>
          )} />
        )}
      </div>

      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>My weekly hours</h2>
        {!profile ? <Skeletons n={1} /> : <WeeklyHours hours={profile.hours} />}
      </div>
    </>
  );
}
