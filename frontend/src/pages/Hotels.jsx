import { useEffect, useState } from 'react';
import { api } from '../api/client';
import HotelCard from '../components/HotelCard';

export default function Hotels() {
  const [hotels, setHotels] = useState([]);
  const [cities, setCities] = useState([]);
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.getCities().then(setCities).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const handle = setTimeout(() => {
      api
        .getHotels({ q, city, sort })
        .then(setHotels)
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }, 250);
    return () => clearTimeout(handle);
  }, [q, city, sort]);

  return (
    <div className="page-body">
      <div className="page-inner">
        <div className="page-header">
          <span className="eyebrow">All properties</span>
          <h1>Browse hotels</h1>
          <p>Search by name, filter by city, and sort by name or nightly rate.</p>
        </div>

        <div className="toolbar">
          <input type="text" placeholder="Search hotels…" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={city} onChange={(e) => setCity(e.target.value)}>
            <option value="">All cities</option>
            {cities.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="newest">Newest first</option>
            <option value="name">Name A–Z</option>
            <option value="price">Price: low to high</option>
          </select>
        </div>

        {error && <div className="error-banner">{error}</div>}

        {loading ? (
          <p className="empty-state">Loading hotels…</p>
        ) : hotels.length === 0 ? (
          <p className="empty-state">No hotels match your filters yet. Try clearing one.</p>
        ) : (
          <div className="hotel-grid">
            {hotels.map((h) => (
              <HotelCard key={h.id} hotel={h} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
