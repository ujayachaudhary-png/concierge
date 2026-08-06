const express = require('express');
const crypto = require('crypto');
const prisma = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

function generateConfirmationCode() {
  // e.g. "CNCRG-9F3K2A" — short, human-readable, unique enough for a demo app.
  return `CNCRG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

function nightsBetween(checkIn, checkOut) {
  const ms = new Date(checkOut) - new Date(checkIn);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

// POST /api/bookings
// body: { roomId, checkIn, checkOut, guests }
// Re-validates availability server-side (never trust the client's search
// results) before committing the reservation, and computes the price itself.
router.post('/', authenticate, async (req, res) => {
  const { roomId, checkIn, checkOut, guests } = req.body;

  if (!roomId || !checkIn || !checkOut) {
    return res.status(400).json({ error: 'roomId, checkIn and checkOut are required' });
  }

  const inDate = new Date(checkIn);
  const outDate = new Date(checkOut);
  const nights = nightsBetween(inDate, outDate);

  if (!(nights > 0)) {
    return res.status(400).json({ error: 'checkOut must be after checkIn' });
  }

  const room = await prisma.room.findUnique({
    where: { id: Number(roomId) },
    include: { bookings: true },
  });
  if (!room) return res.status(404).json({ error: 'Room not found' });

  if (guests && guests > room.capacity) {
    return res.status(400).json({ error: `This room sleeps a maximum of ${room.capacity} guests` });
  }

  const overlapping = room.bookings.some(
    (b) => b.status !== 'CANCELLED' && new Date(b.checkIn) < outDate && new Date(b.checkOut) > inDate
  );
  if (overlapping) {
    return res.status(409).json({ error: 'This room is not available for the selected dates' });
  }

  const totalPrice = Math.round(nights * room.pricePerNight * 100) / 100;

  const booking = await prisma.booking.create({
    data: {
      userId: req.user.id,
      roomId: room.id,
      checkIn: inDate,
      checkOut: outDate,
      guests: guests || 1,
      totalPrice,
      status: 'CONFIRMED',
      confirmationCode: generateConfirmationCode(),
    },
    include: { room: { include: { hotel: true } } },
  });

  res.status(201).json(booking);
});

// GET /api/bookings/me — current user's bookings
router.get('/me', authenticate, async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { userId: req.user.id },
    include: { room: { include: { hotel: true } } },
    orderBy: { checkIn: 'desc' },
  });
  res.json(bookings);
});

// PATCH /api/bookings/:id/cancel — owner or admin
router.patch('/:id/cancel', authenticate, async (req, res) => {
  const booking = await prisma.booking.findUnique({ where: { id: Number(req.params.id) } });
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  if (booking.userId !== req.user.id && req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'You can only cancel your own bookings' });
  }

  const updated = await prisma.booking.update({
    where: { id: booking.id },
    data: { status: 'CANCELLED' },
  });
  res.json(updated);
});

// GET /api/bookings — ADMIN only, all bookings across the system
router.get('/', authenticate, requireRole('ADMIN'), async (req, res) => {
  const bookings = await prisma.booking.findMany({
    include: { room: { include: { hotel: true } }, user: { select: { name: true, email: true } } },
    orderBy: { createdAt: 'desc' },
  });
  res.json(bookings);
});

module.exports = router;
