import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';
import BookingTicket from '../components/BookingTicket';

function CustomerDashboard() {
  const { token } = useAuth();
  const location = useLocation();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  function load() {
    api.customerDashboard(token).then(setData).catch((err) => setError(err.message));
  }

  useEffect(load, [token]);

  async function handleCancel(bookingId) {
    setCancellingId(bookingId);
    try {
      await api.cancelBooking(bookingId, token);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  if (error) return <div className="error-banner">{error}</div>;
  if (!data) return <p className="empty-state">Loading your reservations…</p>;

  const justBooked = location.state?.justBooked;

  return (
    <>
      <div className="page-header">
        <span className="eyebrow">Your stays</span>
        <h1>Dashboard</h1>
        <p>Upcoming and past reservations, with your stamped confirmation codes.</p>
      </div>

      {justBooked && (
        <div className="card" style={{ marginBottom: 24, borderColor: 'var(--brass)' }}>
          Booking confirmed — reference <strong className="mono">{justBooked}</strong>.
        </div>
      )}

      <h2 style={{ fontSize: 18, marginBottom: 12 }}>Upcoming</h2>
      {data.upcoming.length === 0 ? (
        <p className="empty-state">
          No upcoming stays. <Link to="/hotels" style={{ color: 'var(--pine-deep)', fontWeight: 600 }}>Browse hotels →</Link>
        </p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
          {data.upcoming.map((b) => (
            <BookingTicket key={b.id} booking={b} onCancel={handleCancel} cancelling={cancellingId === b.id} />
          ))}
        </div>
      )}

      <h2 style={{ fontSize: 18, marginBottom: 12 }}>Past & cancelled</h2>
      {data.past.length === 0 ? (
        <p className="empty-state">Nothing here yet.</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {data.past.map((b) => (
            <BookingTicket key={b.id} booking={b} />
          ))}
        </div>
      )}
    </>
  );
}

function AdminDashboard() {
  const { token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.adminDashboard(token).then(setData).catch((err) => setError(err.message));
  }, [token]);

  if (error) return <div className="error-banner">{error}</div>;
  if (!data) return <p className="empty-state">Loading analytics…</p>;

  return (
    <>
      <div className="page-header">
        <span className="eyebrow">Property analytics</span>
        <h1>Admin dashboard</h1>
        <p>An overview of bookings, revenue, and occupancy across every hotel.</p>
      </div>

      <div className="stat-grid">
        <div className="card stat-card"><div className="value">{data.totalBookings}</div><div className="label">Active bookings</div></div>
        <div className="card stat-card"><div className="value">${data.totalRevenue}</div><div className="label">Total revenue</div></div>
        <div className="card stat-card"><div className="value">{data.occupancyRate}%</div><div className="label">Occupancy today</div></div>
        <div className="card stat-card"><div className="value">{data.totalHotels}</div><div className="label">Hotels</div></div>
      </div>

      <h2 style={{ fontSize: 18, marginBottom: 12 }}>Most booked hotels</h2>
      {data.popularHotels.length === 0 ? (
        <p className="empty-state">No bookings yet.</p>
      ) : (
        <table className="table-simple card">
          <thead><tr><th>Hotel</th><th>Bookings</th><th>Revenue</th></tr></thead>
          <tbody>
            {data.popularHotels.map((h) => (
              <tr key={h.id}>
                <td><Link to={`/hotels/${h.id}`}>{h.name}</Link></td>
                <td className="mono">{h.bookings}</td>
                <td className="mono">${h.revenue}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  return (
    <div className="page-body">
      <div className="page-inner">
        {user?.role === 'ADMIN' ? <AdminDashboard /> : <CustomerDashboard />}
      </div>
    </div>
  );
}
