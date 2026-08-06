import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function plusDays(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

export default function HotelDetail() {
  const { id } = useParams();
  const [hotel, setHotel] = useState(null);
  const [error, setError] = useState('');
  const [checkIn, setCheckIn] = useState(todayStr());
  const [checkOut, setCheckOut] = useState(plusDays(todayStr(), 2));
  const [availableRooms, setAvailableRooms] = useState(null); // null = not searched yet
  const [searching, setSearching] = useState(false);
  const [bookingRoomId, setBookingRoomId] = useState(null);
  const { user, token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.getHotel(id).then(setHotel).catch((err) => setError(err.message));
  }, [id]);

  async function searchAvailability() {
    setSearching(true);
    setError('');
    try {
      const rooms = await api.getRooms({ hotelId: id, checkIn, checkOut });
      setAvailableRooms(rooms);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  }

  async function handleBook(roomId) {
    if (!user) {
      navigate('/login');
      return;
    }
    setBookingRoomId(roomId);
    setError('');
    try {
      const booking = await api.createBooking({ roomId, checkIn, checkOut, guests: 1 }, token);
      navigate('/dashboard', { state: { justBooked: booking.confirmationCode } });
    } catch (err) {
      setError(err.message);
    } finally {
      setBookingRoomId(null);
    }
  }

  if (error && !hotel) return <div className="page-body"><div className="page-inner error-banner">{error}</div></div>;
  if (!hotel) return <p className="empty-state">Loading hotel…</p>;

  const roomsToShow = availableRooms ?? hotel.rooms;

  return (
    <div>
      <div className="hotel-detail-header">
        <div className="page-inner">
          <span className="eyebrow">{hotel.city}</span>
          <h1>{hotel.name}</h1>
          <p style={{ color: 'var(--mist)', maxWidth: '60ch', lineHeight: 1.6 }}>{hotel.description}</p>
          <p className="mono" style={{ fontSize: 12, color: 'var(--mist)', marginTop: 8 }}>{hotel.address}</p>
        </div>
      </div>

      <div className="page-body">
        <div className="page-inner">
          <div className="toolbar">
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Check-in</label>
              <input type="date" value={checkIn} min={todayStr()} onChange={(e) => setCheckIn(e.target.value)} />
            </div>
            <div className="form-field" style={{ marginBottom: 0 }}>
              <label>Check-out</label>
              <input type="date" value={checkOut} min={plusDays(checkIn, 1)} onChange={(e) => setCheckOut(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={searchAvailability} disabled={searching}>
              {searching ? 'Checking…' : 'Check availability'}
            </button>
          </div>

          {error && <div className="error-banner">{error}</div>}

          <h2 style={{ fontSize: 20, marginBottom: 16 }}>
            {availableRooms ? 'Available rooms for your dates' : 'All room types'}
          </h2>

          {roomsToShow.length === 0 ? (
            <p className="empty-state">No rooms available for the selected dates. Try different dates.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {roomsToShow.map((room) => (
                <div className="card room-card" key={room.id}>
                  <div className="room-info">
                    <span className="pill" style={{ marginBottom: 6 }}>{room.type}</span>
                    <h4>Room {room.roomNumber}</h4>
                    <p>{room.description} · Sleeps {room.capacity}</p>
                  </div>
                  <div className="room-price">
                    <div className="amount">${room.pricePerNight}</div>
                    <div className="unit">per night</div>
                    <button
                      className="btn btn-primary"
                      style={{ marginTop: 10 }}
                      onClick={() => handleBook(room.id)}
                      disabled={bookingRoomId === room.id}
                    >
                      {bookingRoomId === room.id ? 'Booking…' : user ? 'Reserve' : 'Log in to book'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
