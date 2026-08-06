const express = require('express');
const prisma = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/rooms?hotelId=&type=&minPrice=&maxPrice=&checkIn=&checkOut=&sort=
// Public — searches rooms across all hotels (or one hotel), filtered by
// type and price range, and — if checkIn/checkOut are supplied — restricted
// to rooms with no overlapping CONFIRMED/PENDING booking in that range.
router.get('/', async (req, res) => {
  const { hotelId, type, minPrice, maxPrice, checkIn, checkOut, sort } = req.query;

  const where = {
    AND: [
      hotelId ? { hotelId: Number(hotelId) } : {},
      type ? { type } : {},
      minPrice ? { pricePerNight: { gte: Number(minPrice) } } : {},
      maxPrice ? { pricePerNight: { lte: Number(maxPrice) } } : {},
    ],
  };

  let rooms = await prisma.room.findMany({
    where,
    include: { hotel: { select: { id: true, name: true, city: true } }, bookings: true },
    orderBy: sort === 'price-desc' ? { pricePerNight: 'desc' } : { pricePerNight: 'asc' },
  });

  if (checkIn && checkOut) {
    const inDate = new Date(checkIn);
    const outDate = new Date(checkOut);
    rooms = rooms.filter((room) => {
      const overlapping = room.bookings.some(
        (b) =>
          b.status !== 'CANCELLED' &&
          new Date(b.checkIn) < outDate &&
          new Date(b.checkOut) > inDate
      );
      return !overlapping;
    });
  }

  // Don't leak other guests' booking data in the search response.
  res.json(rooms.map(({ bookings, ...room }) => room));
});

// GET /api/rooms/:id
router.get('/:id', async (req, res) => {
  const room = await prisma.room.findUnique({
    where: { id: Number(req.params.id) },
    include: { hotel: true },
  });
  if (!room) return res.status(404).json({ error: 'Room not found' });
  res.json(room);
});

// POST /api/rooms — ADMIN only
router.post('/', authenticate, requireRole('ADMIN'), async (req, res) => {
  const { hotelId, roomNumber, type, pricePerNight, capacity, description } = req.body;
  if (!hotelId || !roomNumber || !pricePerNight || !description) {
    return res.status(400).json({ error: 'hotelId, roomNumber, pricePerNight and description are required' });
  }
  const room = await prisma.room.create({
    data: {
      hotelId: Number(hotelId),
      roomNumber,
      type: type || 'SINGLE',
      pricePerNight: Number(pricePerNight),
      capacity: Number(capacity) || 1,
      description,
    },
  });
  res.status(201).json(room);
});

// PUT /api/rooms/:id — ADMIN only
router.put('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  const { roomNumber, type, pricePerNight, capacity, description } = req.body;
  const room = await prisma.room.update({
    where: { id: Number(req.params.id) },
    data: {
      roomNumber,
      type,
      pricePerNight: pricePerNight !== undefined ? Number(pricePerNight) : undefined,
      capacity: capacity !== undefined ? Number(capacity) : undefined,
      description,
    },
  });
  res.json(room);
});

// DELETE /api/rooms/:id — ADMIN only
router.delete('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  await prisma.room.delete({ where: { id: Number(req.params.id) } });
  res.status(204).send();
});

module.exports = router;
