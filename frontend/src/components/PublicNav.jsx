import { Link } from 'react-router-dom';
import { useAuth, homeFor } from '../context/AuthContext.jsx';
import { BrandMark } from './ui.jsx';

export default function PublicNav({ onHero = false }) {
  const { user } = useAuth();
  return (
    <nav className={`public-nav ${onHero ? 'on-hero' : 'solid'}`}>
      <Link to="/" className="brand"><span className="brand-mark"><BrandMark /></span><span className="brand-name">Clinic Care</span></Link>
      <span className="nav-links">
        <Link className="btn btn-sm" style={{ color: onHero ? '#fff' : 'var(--ink)' }} to="/doctors">Our doctors</Link>
        {user ? (
          <Link className={`btn btn-sm ${onHero ? 'btn-light' : 'btn-primary'}`} to={homeFor(user)}>My dashboard</Link>
        ) : (
          <>
            <Link className="btn btn-sm" style={{ color: onHero ? '#fff' : 'var(--ink)' }} to="/login">Sign in</Link>
            <Link className={`btn btn-sm ${onHero ? 'btn-light' : 'btn-primary'}`} to="/register">Create account</Link>
          </>
        )}
      </span>
    </nav>
  );
}
