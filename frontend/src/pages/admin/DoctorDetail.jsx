import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../api.js';
import PatientAppointments from '../../components/PatientAppointments.jsx';
import WeeklyHours from '../../components/WeeklyHours.jsx';
import { Avatar, Icon, Modal, Skeletons, useToast } from '../../components/ui.jsx';

// Admin view of one doctor's profile, with every appointment booked with that doctor.
export default function AdminDoctorDetail() {
  const { id } = useParams();
  const toast = useToast();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get(`/admin/doctors/${id}`).then(setData).catch((e) => setError(e.message)), [id]);
  useEffect(() => { load(); }, [load]);

  const remove = async () => {
    setBusy(true);
    try { await api.del(`/admin/doctors/${id}`); toast.success('Doctor removed.'); nav('/admin/doctors', { replace: true }); }
    catch (e) { toast.error(e.message); setConfirm(false); } finally { setBusy(false); }
  };

  if (error) return <><Link to="/admin/doctors" className="link-back">‹ All doctors</Link><div className="form-error">{error}</div></>;
  if (!data) return <Skeletons n={3} />;
  const d = data.doctor;
  return (
    <>
      <Link to="/admin/doctors" className="link-back">‹ All doctors</Link>
      <div className="card profile-head" style={{ marginBottom: '1.25rem' }}>
        <Avatar name={d.name} large />
        <div style={{ flex: 1, minWidth: 220 }}>
          <h1 style={{ fontSize: '1.9rem' }}>{d.name} {d.must_change_password && <span className="badge badge-warn">Awaiting first login</span>}</h1>
          <p style={{ margin: '.3rem 0 .5rem' }}><span className="tag">{d.specialty}</span></p>
          <p className="muted small">{[d.email, d.phone].filter(Boolean).join(' · ')}</p>
          {d.bio && <p className="muted" style={{ marginTop: '.4rem' }}>{d.bio}</p>}
        </div>
        <div className="flex flex-wrap">
          <Link className="btn btn-ghost btn-sm" to={`/doctors/${d.id}`}>Public profile</Link>
          <button className="btn btn-danger btn-sm" onClick={() => setConfirm(true)}><Icon name="trash" size={16} />Remove</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <h2 style={{ marginBottom: '1rem' }}>Appointments with {d.name}</h2>
        <PatientAppointments appointments={data.appointments} />
      </div>
      <div className="card">
        <h2 style={{ marginBottom: '1rem' }}>Weekly hours</h2>
        <WeeklyHours hours={data.hours} />
      </div>

      {confirm && (
        <Modal title="Remove this doctor?" onClose={() => setConfirm(false)}>
          <p className="muted small">{d.name}’s account, weekly hours and appointment history will be permanently deleted. This is blocked while patients still have upcoming bookings.</p>
          <div className="modal-actions">
            <button className="btn btn-ghost" onClick={() => setConfirm(false)}>Keep doctor</button>
            <button className="btn btn-danger" disabled={busy} onClick={remove}>{busy ? 'Removing…' : 'Remove doctor'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
