const statusClass = {
  CONFIRMED: 'pill-confirmed',
  PENDING: 'pill-pending',
  CANCELLED: 'pill-cancelled',
  COMPLETED: 'pill-completed',
};

function formatDate(d) {
  return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

// Renders a booking as a ticket/ledger-receipt rather than a plain row —
// reinforces the "stamped reservation" concept central to Concierge.
export default function BookingTicket({ booking, onCancel, cancelling }) {
  const nights = Math.round(
    (new Date(booking.checkOut) - new Date(booking.checkIn)) / (1000 * 60 * 60 * 24)
  );
  const stampLabel =
    booking.status === 'CANCELLED' ? 'Cancelled' : booking.status === 'PENDING' ? 'Pending' : 'Confirmed';
  const stampClass = booking.status === 'CANCELLED' ? 'cancelled' : booking.status === 'PENDING' ? 'pending' : '';

  return (
    <div className="ticket">
      <div className="ticket-main">
        <div className="ticket-route">
          <span className="city">{booking.room.hotel.name}</span>
          <span className="pill" style={{ marginLeft: 8 }}>{booking.room.type}</span>
        </div>
        <p className="mono" style={{ fontSize: 12, color: 'var(--ink-soft)', margin: 0 }}>
          {booking.room.hotel.city} · Room {booking.room.roomNumber}
        </p>
        <div className="ticket-meta-row">
          <div>
            <div className="label">Check-in</div>
            <div className="value">{formatDate(booking.checkIn)}</div>
          </div>
          <div>
            <div className="label">Check-out</div>
            <div className="value">{formatDate(booking.checkOut)}</div>
          </div>
          <div>
            <div className="label">Nights</div>
            <div className="value">{nights}</div>
          </div>
          <div>
            <div className="label">Guests</div>
            <div className="value">{booking.guests}</div>
          </div>
        </div>
        {onCancel && booking.status === 'CONFIRMED' && (
          <button
            className="btn btn-danger"
            style={{ marginTop: 16 }}
            onClick={() => onCancel(booking.id)}
            disabled={cancelling}
          >
            {cancelling ? 'Cancelling…' : 'Cancel booking'}
          </button>
        )}
      </div>
      <div className="ticket-divider" />
      <div className="ticket-stub">
        <span className="code">{booking.confirmationCode}</span>
        <span className={`stamp ${stampClass}`}>{stampLabel}</span>
        <span className="mono" style={{ fontSize: 15, fontWeight: 700 }}>${booking.totalPrice.toFixed(2)}</span>
      </div>
    </div>
  );
}
