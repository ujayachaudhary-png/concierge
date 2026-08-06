import { Link } from 'react-router-dom';

export default function HotelCard({ hotel }) {
  return (
    <Link to={`/hotels/${hotel.id}`} className="card hotel-card">
      <span className="cat">{hotel.city}</span>
      <h3>{hotel.name}</h3>
      <p className="desc">{hotel.description}</p>
      <div className="meta-row">
        <span>{hotel._count?.rooms ?? hotel.rooms?.length ?? 0} room types</span>
        {hotel.fromPrice != null && (
          <span className="from-price">from ${hotel.fromPrice}/night</span>
        )}
      </div>
    </Link>
  );
}
