import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Avatar, BrandMark, Icon } from './ui.jsx';

const NAV = {
  patient: [
    { to: '/patient', label: 'Home', icon: 'home', end: true },
    { to: '/patient/book', label: 'Doctors', icon: 'users' },
    { to: '/patient/appointments', label: 'My visits', icon: 'calendar' },
  ],
  doctor: [
    { to: '/doctor', label: 'My profile', icon: 'user', end: true },
    { to: '/doctor/day', label: 'My day', icon: 'clock' },
    { to: '/doctor/availability', label: 'Availability', icon: 'calendar' },
  ],
  admin: [
    { to: '/admin', label: 'Overview', icon: 'chart', end: true },
    { to: '/admin/doctors', label: 'Doctors', icon: 'users' },
    { to: '/admin/appointments', label: 'Appointments', icon: 'list' },
  ],
};

export default function Layout() {
  const { user, logout } = useAuth();
  const items = NAV[user.role] || [];
  return (
    <div className="shell">
      <header className="mobile-top">
        <span className="flex"><span className="brand-mark" style={{ width: 36, height: 36 }}><BrandMark size={28} /></span><span className="brand-name">Clinic Care</span></span>
        <button className="icon-btn" style={{ color: '#fff' }} onClick={logout} aria-label="Sign out"><Icon name="logout" /></button>
      </header>

      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark"><BrandMark /></span>
          <span className="brand-name">Clinic Care</span>
        </div>
        <nav className="nav" aria-label="Main">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} end={i.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              <Icon name={i.icon} /><span>{i.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="side-foot">
          <div className="who"><Avatar name={user.name} /><div style={{ minWidth: 0 }}><b>{user.name}</b><span>{user.role === 'admin' ? 'Administrator' : user.role === 'doctor' ? 'Doctor' : 'Patient'}</span></div></div>
          <button className="logout" onClick={logout}><Icon name="logout" size={18} />Sign out</button>
        </div>
      </aside>

      <main className="main view" key={user.role}><Outlet /></main>
    </div>
  );
}
