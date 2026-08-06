import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client';
import { useAuth } from '../context/AuthContext';

const emptyRoom = () => ({ roomNumber: '', type: 'SINGLE', pricePerNight: '', capacity: 1, description: '' });

export default function AdminHotelForm() {
  const { token } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [city, setCity] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [rooms, setRooms] = useState([emptyRoom()]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateRoom(i, field, value) {
    setRooms((prev) => prev.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)));
  }
  function addRoom() {
    setRooms((prev) => [...prev, emptyRoom()]);
  }
  function removeRoom(i) {
    setRooms((prev) => prev.filter((_, idx) => idx !== i));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const hotel = await api.createHotel({ name, city, address, description }, token);

      for (const r of rooms) {
        if (!r.roomNumber.trim() || !r.pricePerNight) continue;
        await api.createRoom(
          {
            hotelId: hotel.id,
            roomNumber: r.roomNumber,
            type: r.type,
            pricePerNight: Number(r.pricePerNight),
            capacity: Number(r.capacity) || 1,
            description: r.description || `${r.type} room`,
          },
          token
        );
      }

      navigate(`/hotels/${hotel.id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="page-body">
      <div className="page-inner" style={{ maxWidth: 720 }}>
        <div className="page-header">
          <span className="eyebrow">Admin</span>
          <h1>Add a hotel</h1>
          <p>Enter the property details, then define its room types and nightly rates.</p>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="card" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 16 }}>Property details</h2>
            <div className="form-field">
              <label>Hotel name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Description</label>
              <textarea required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
            <div style={{ display: 'flex', gap: 16 }}>
              <div className="form-field" style={{ flex: 1 }}>
                <label>City</label>
                <input required value={city} onChange={(e) => setCity(e.target.value)} />
              </div>
              <div className="form-field" style={{ flex: 2 }}>
                <label>Address</label>
                <input required value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 20 }}>
            <h2 style={{ fontSize: 16, marginBottom: 16 }}>Room types</h2>
            {rooms.map((r, i) => (
              <div key={i} style={{ borderBottom: '1px solid var(--line)', paddingBottom: 12, marginBottom: 12 }}>
                <div style={{ display: 'flex', gap: 16 }}>
                  <div className="form-field" style={{ flex: 1 }}>
                    <label>Room number</label>
                    <input value={r.roomNumber} onChange={(e) => updateRoom(i, 'roomNumber', e.target.value)} />
                  </div>
                  <div className="form-field" style={{ flex: 1 }}>
                    <label>Type</label>
                    <select value={r.type} onChange={(e) => updateRoom(i, 'type', e.target.value)}>
                      <option value="SINGLE">Single</option>
                      <option value="DOUBLE">Double</option>
                      <option value="SUITE">Suite</option>
                      <option value="DELUXE">Deluxe</option>
                    </select>
                  </div>
                  <div className="form-field" style={{ flex: 1 }}>
                    <label>Price/night ($)</label>
                    <input type="number" min="0" value={r.pricePerNight} onChange={(e) => updateRoom(i, 'pricePerNight', e.target.value)} />
                  </div>
                  <div className="form-field" style={{ flex: 1 }}>
                    <label>Capacity</label>
                    <input type="number" min="1" value={r.capacity} onChange={(e) => updateRoom(i, 'capacity', e.target.value)} />
                  </div>
                </div>
                <div className="form-field">
                  <label>Description</label>
                  <input value={r.description} onChange={(e) => updateRoom(i, 'description', e.target.value)} placeholder="Optional" />
                </div>
                {rooms.length > 1 && (
                  <button type="button" className="btn btn-danger" onClick={() => removeRoom(i)}>Remove room</button>
                )}
              </div>
            ))}
            <button type="button" className="btn btn-secondary" onClick={addRoom}>+ Add room type</button>
          </div>

          <button className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Publishing…' : 'Publish hotel'}
          </button>
        </form>
      </div>
    </div>
  );
}
