const express = require('express');
const prisma = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/hotels?q=&city=&sort=
// Public — search by name/description, filter by city, sort by name or
// lowest room price.
router.get('/', async (req, res) => {
  const { q, city, sort } = req.query;

  const where = {
    AND: [
      q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
            ],
          }
        : {},
      city ? { city: { equals: city, mode: 'insensitive' } } : {},
    ],
  };

  const hotels = await prisma.hotel.findMany({
    where,
    include: {
      rooms: { select: { pricePerNight: true } },
      _count: { select: { rooms: true } },
    },
    orderBy: sort === 'name' ? { name: 'asc' } : { createdAt: 'desc' },
  });

  // Attach a computed "from" price (lowest room rate) for display/sorting.
  let results = hotels.map((h) => ({
    ...h,
    fromPrice: h.rooms.length ? Math.min(...h.rooms.map((r) => r.pricePerNight)) : null,
  }));

  if (sort === 'price') {
    results = results.sort((a, b) => (a.fromPrice ?? Infinity) - (b.fromPrice ?? Infinity));
  }

  res.json(results);
});

// GET /api/hotels/cities — distinct cities, used to populate filter UI
router.get('/cities', async (req, res) => {
  const rows = await prisma.hotel.findMany({ select: { city: true }, distinct: ['city'] });
  res.json(rows.map((r) => r.city));
});

// GET /api/hotels/:id — hotel detail with rooms
router.get('/:id', async (req, res) => {
  const hotel = await prisma.hotel.findUnique({
    where: { id: Number(req.params.id) },
    include: { rooms: { orderBy: { pricePerNight: 'asc' } } },
  });
  if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
  res.json(hotel);
});

// POST /api/hotels — ADMIN only
router.post('/', authenticate, requireRole('ADMIN'), async (req, res) => {
  const { name, city, address, description } = req.body;
  if (!name || !city || !address || !description) {
    return res.status(400).json({ error: 'name, city, address and description are required' });
  }
  const hotel = await prisma.hotel.create({ data: { name, city, address, description } });
  res.status(201).json(hotel);
});

// PUT /api/hotels/:id — ADMIN only
router.put('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  const { name, city, address, description } = req.body;
  const hotel = await prisma.hotel.update({
    where: { id: Number(req.params.id) },
    data: { name, city, address, description },
  });
  res.json(hotel);
});

// DELETE /api/hotels/:id — ADMIN only
router.delete('/:id', authenticate, requireRole('ADMIN'), async (req, res) => {
  await prisma.hotel.delete({ where: { id: Number(req.params.id) } });
  res.status(204).send();
});

module.exports = router;
