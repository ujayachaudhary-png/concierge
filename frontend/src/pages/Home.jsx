import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function LedgerPattern() {
  // Decorative ledger-line pattern for the hero background.
  const rows = Array.from({ length: 8 });
  return (
    <svg className="hero-pattern" viewBox="0 0 800 400" preserveAspectRatio="none" aria-hidden="true">
      {rows.map((_, i) => (
        <line key={i} x1="0" y1={30 + i * 45} x2="800" y2={30 + i * 45} stroke="var(--line-dark)" strokeWidth="1" />
      ))}
      <circle cx="700" cy="80" r="46" fill="none" stroke="var(--brass)" strokeWidth="1.5" opacity="0.5" />
      <circle cx="90" cy="330" r="30" fill="none" stroke="var(--pine)" strokeWidth="1.5" opacity="0.5" />
    </svg>
  );
}

export default function Home() {
  const { user } = useAuth();

  return (
    <div>
      <section className="hero">
        <LedgerPattern />
        <div className="hero-inner">
          <span className="eyebrow">Reservations, kept like a ledger</span>
          <h1>Book the room. Get the stamp. Show up.</h1>
          <p className="lede">
            Concierge turns hotel booking into a clean paper trail — search by
            city and date, reserve a room, and hold a confirmation you can
            actually read.
          </p>
          <div className="hero-actions">
            <Link to="/hotels" className="btn btn-primary">Browse hotels</Link>
            {!user && (
              <Link to="/register" className="btn btn-secondary" style={{ color: 'var(--paper)', borderColor: 'var(--line-dark)' }}>
                Create an account
              </Link>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
