import { Navigate, Route, Routes } from 'react-router-dom';
import { homeFor, useAuth } from './context/AuthContext.jsx';
import { Spinner } from './components/ui.jsx';
import Layout from './components/Layout.jsx';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ChangePassword from './pages/ChangePassword.jsx';
import PatientHome from './pages/patient/Home.jsx';
import Book from './pages/patient/Book.jsx';
import MyAppointments from './pages/patient/MyAppointments.jsx';
import DoctorDay from './pages/doctor/Day.jsx';
import DoctorProfilePage from './pages/doctor/Profile.jsx';
import Doctors from './pages/Doctors.jsx';
import DoctorProfile from './pages/DoctorProfile.jsx';
import AdminDoctorDetail from './pages/admin/DoctorDetail.jsx';
import Availability from './pages/doctor/Availability.jsx';
import AdminOverview from './pages/admin/Overview.jsx';
import AdminDoctors from './pages/admin/Doctors.jsx';
import AdminAppointments from './pages/admin/Appointments.jsx';

/** Gate: must be signed in, have the right role, and must not be on a temporary password. */
function Protected({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.must_change_password) return <Navigate to="/change-password" replace />;
  if (role && user.role !== role) return <Navigate to={homeFor(user)} replace />;
  return children;
}

/** Login / register / landing bounce signed-in people to their own home. */
function Guest({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Spinner />;
  return user ? <Navigate to={homeFor(user)} replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Guest><Landing /></Guest>} />
      <Route path="/login" element={<Guest><Login /></Guest>} />
      <Route path="/register" element={<Guest><Register /></Guest>} />
      <Route path="/change-password" element={<ChangePassword />} />
      <Route path="/doctors" element={<Doctors />} />
      <Route path="/doctors/:id" element={<DoctorProfile />} />

      <Route path="/patient" element={<Protected role="patient"><Layout /></Protected>}>
        <Route index element={<PatientHome />} />
        <Route path="book" element={<Book />} />
        <Route path="appointments" element={<MyAppointments />} />
      </Route>

      <Route path="/doctor" element={<Protected role="doctor"><Layout /></Protected>}>
        <Route index element={<DoctorProfilePage />} />
        <Route path="day" element={<DoctorDay />} />
        <Route path="availability" element={<Availability />} />
      </Route>

      <Route path="/admin" element={<Protected role="admin"><Layout /></Protected>}>
        <Route index element={<AdminOverview />} />
        <Route path="doctors" element={<AdminDoctors />} />
        <Route path="doctors/:id" element={<AdminDoctorDetail />} />
        <Route path="appointments" element={<AdminAppointments />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
