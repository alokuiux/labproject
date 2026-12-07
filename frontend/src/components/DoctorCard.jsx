import { Link } from 'react-router-dom';
import { Avatar } from './ui.jsx';
import { DAY_SHORT } from '../utils/date.js';

const TONES = ['', 'sky', 'sun', 'coral'];

export default function DoctorCard({ d, index = 0, basePath = '/doctors' }) {
  return (
    <div className="doc-card">
      <div className="flex">
        <Avatar name={d.name} tone={TONES[index % TONES.length]} large />
        <div style={{ minWidth: 0 }}><h3>{d.name}</h3><span className="tag">{d.specialty}</span></div>
      </div>
      <p className="bio">{d.bio || 'Available for consultation by appointment.'}</p>
      <div className="days-row" aria-label="Working days">
        {DAY_SHORT.map((n, i) => <span key={n} className={d.weekdays.includes(i) ? 'on' : ''}>{n}</span>)}
      </div>
      <div className="flex">
        <Link className="btn btn-primary btn-sm" to={`${basePath}/${d.id}`}>View profile &amp; book</Link>
      </div>
    </div>
  );
}
