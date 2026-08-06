const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const prisma = new PrismaClient();

function code() {
  return `CNCRG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

async function main() {
  console.log('Seeding database...');

  const adminPassword = await bcrypt.hash('AdminPass123', 10);
  const customerPassword = await bcrypt.hash('GuestPass123', 10);

  await prisma.user.upsert({
    where: { email: 'admin@concierge.dev' },
    update: {},
    create: { name: 'Priya Manager', email: 'admin@concierge.dev', passwordHash: adminPassword, role: 'ADMIN' },
  });

  const guest = await prisma.user.upsert({
    where: { email: 'guest@concierge.dev' },
    update: {},
    create: { name: 'Jordan Guest', email: 'guest@concierge.dev', passwordHash: customerPassword, role: 'CUSTOMER' },
  });

  const hotelData = [
    {
      name: 'Harborline Hotel',
      city: 'Karachi',
      address: '12 Marine Drive, Karachi',
      description: 'A waterfront hotel with skyline views and a rooftop pool.',
      rooms: [
        { roomNumber: '101', type: 'SINGLE', pricePerNight: 60, capacity: 1, description: 'Cosy single room, city view.' },
        { roomNumber: '204', type: 'DOUBLE', pricePerNight: 95, capacity: 2, description: 'Double room with harbor view.' },
        { roomNumber: '310', type: 'SUITE', pricePerNight: 180, capacity: 4, description: 'Two-room suite with lounge.' },
      ],
    },
    {
      name: 'Ridgeline Lodge',
      city: 'Islamabad',
      address: '4 Margalla Road, Islamabad',
      description: 'A quiet hillside lodge close to the trailheads.',
      rooms: [
        { roomNumber: '12', type: 'SINGLE', pricePerNight: 50, capacity: 1, description: 'Simple room with mountain view.' },
        { roomNumber: '18', type: 'DOUBLE', pricePerNight: 85, capacity: 2, description: 'Double room, private balcony.' },
        { roomNumber: '25', type: 'DELUXE', pricePerNight: 150, capacity: 3, description: 'Deluxe room with fireplace.' },
      ],
    },
    {
      name: 'Old Town Inn',
      city: 'Lahore',
      address: '77 Heritage Lane, Lahore',
      description: 'A boutique inn inside a restored 19th-century building.',
      rooms: [
        { roomNumber: 'A1', type: 'SINGLE', pricePerNight: 45, capacity: 1, description: 'Compact heritage room.' },
        { roomNumber: 'A2', type: 'DOUBLE', pricePerNight: 75, capacity: 2, description: 'Courtyard-facing double.' },
        { roomNumber: 'B1', type: 'SUITE', pricePerNight: 160, capacity: 4, description: 'Corner suite with sitting room.' },
      ],
    },
  ];

  const createdHotels = [];
  for (const h of hotelData) {
    const existing = await prisma.hotel.findFirst({ where: { name: h.name } });
    const hotel =
      existing ||
      (await prisma.hotel.create({
        data: {
          name: h.name,
          city: h.city,
          address: h.address,
          description: h.description,
          rooms: { create: h.rooms },
        },
      }));
    createdHotels.push(hotel);
    console.log(`Created hotel: ${hotel.name}`);
  }

  // Give the demo guest one upcoming booking.
  const harborline = await prisma.hotel.findFirst({ where: { name: 'Harborline Hotel' }, include: { rooms: true } });
  if (harborline) {
    const room = harborline.rooms.find((r) => r.type === 'DOUBLE');
    const checkIn = new Date();
    checkIn.setDate(checkIn.getDate() + 14);
    const checkOut = new Date(checkIn);
    checkOut.setDate(checkOut.getDate() + 3);

    const alreadyBooked = await prisma.booking.findFirst({ where: { userId: guest.id } });
    if (!alreadyBooked && room) {
      await prisma.booking.create({
        data: {
          userId: guest.id,
          roomId: room.id,
          checkIn,
          checkOut,
          guests: 2,
          totalPrice: room.pricePerNight * 3,
          status: 'CONFIRMED',
          confirmationCode: code(),
        },
      });
    }
  }

  console.log('Seed complete.');
  console.log('Admin login: admin@concierge.dev / AdminPass123');
  console.log('Guest login: guest@concierge.dev / GuestPass123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
