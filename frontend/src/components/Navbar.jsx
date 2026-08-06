import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="topbar">
      <Link to="/" className="brand">
        <span className="brand-mark">⌂</span> Concierge
      </Link>
      <nav className="nav-links">
        <Link to="/hotels">Hotels</Link>
        {user && <Link to="/dashboard">Dashboard</Link>}
        {user?.role === 'ADMIN' && <Link to="/admin/hotels/new">New Hotel</Link>}
        {user ? (
          <>
            <span className="role-tag">{user.role}</span>
            <span>{user.name}</span>
            <button
              className="btn btn-secondary"
              style={{ color: 'var(--paper)', borderColor: 'var(--line-dark)' }}
              onClick={() => {
                logout();
                navigate('/');
              }}
            >
              Log out
            </button>
          </>
        ) : (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="btn btn-primary">Sign up</Link>
          </>
        )}
      </nav>
    </header>
  );
}
