const express = require('express');
const prisma = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/dashboard/customer — the logged-in customer's upcoming and past stays.
router.get('/customer', authenticate, async (req, res) => {
  const bookings = await prisma.booking.findMany({
    where: { userId: req.user.id },
    include: { room: { include: { hotel: true } } },
    orderBy: { checkIn: 'asc' },
  });

  const now = new Date();
  const upcoming = bookings.filter((b) => new Date(b.checkOut) >= now && b.status !== 'CANCELLED');
  const past = bookings.filter((b) => new Date(b.checkOut) < now || b.status === 'CANCELLED');

  res.json({ upcoming, past });
});

// GET /api/dashboard/admin — ADMIN only, platform-wide analytics:
// total bookings/revenue, occupancy rate, and most-booked hotels.
router.get('/admin', authenticate, requireRole('ADMIN'), async (req, res) => {
  const [totalBookings, totalHotels, totalRooms, bookings] = await Promise.all([
    prisma.booking.count({ where: { status: { not: 'CANCELLED' } } }),
    prisma.hotel.count(),
    prisma.room.count(),
    prisma.booking.findMany({
      where: { status: { not: 'CANCELLED' } },
      include: { room: { include: { hotel: true } } },
    }),
  ]);

  const totalRevenue = Math.round(bookings.reduce((sum, b) => sum + b.totalPrice, 0) * 100) / 100;

  // Rough occupancy: nights booked vs. nights available today across all rooms
  // (a simplified same-day snapshot, adequate for a reporting dashboard demo).
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const occupiedToday = bookings.filter(
    (b) => new Date(b.checkIn) <= today && new Date(b.checkOut) > today
  ).length;
  const occupancyRate = totalRooms ? Math.round((occupiedToday / totalRooms) * 100) : 0;

  const hotelCounts = {};
  for (const b of bookings) {
    const h = b.room.hotel;
    hotelCounts[h.id] = hotelCounts[h.id] || { id: h.id, name: h.name, bookings: 0, revenue: 0 };
    hotelCounts[h.id].bookings += 1;
    hotelCounts[h.id].revenue += b.totalPrice;
  }
  const popularHotels = Object.values(hotelCounts)
    .sort((a, b) => b.bookings - a.bookings)
    .slice(0, 5)
    .map((h) => ({ ...h, revenue: Math.round(h.revenue * 100) / 100 }));

  res.json({ totalBookings, totalHotels, totalRooms, totalRevenue, occupancyRate, popularHotels });
});

module.exports = router;
