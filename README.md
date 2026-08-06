# Concierge — Hotel Reservation System

A full-stack hotel booking platform: search hotels by city, check room
availability by date, reserve a room, and get a stamped confirmation. Built
for the CMS22204 Full Stack Application Development brief.

- **Frontend:** React (Vite) + React Router
- **Backend:** Node.js + Express, RESTful API
- **Database:** PostgreSQL via Prisma ORM
- **Auth:** JWT, role-based access (`CUSTOMER` / `ADMIN`)

> **Note on the brief's ORM requirement:** the brief specifies "integrate a
> Django ORM" under the Node.js backend section. Django ORM is Python-only
> and cannot run inside a Node.js process. **Prisma** is used here as the
> direct Node-native equivalent — schema-first models, migrations, and a
> type-safe query builder, the same role Django ORM plays in a Django stack.

---

## 1. Problem statement & target users

Independent travelers booking hotels directly (rather than through an
aggregator) need a simple way to check whether a specific room is free for
specific dates, and hotel staff need visibility into bookings and revenue
without digging through a spreadsheet. Concierge covers both sides of that
transaction in one system.

**Target users:**
- **Guests/customers** — search hotels by city or keyword, check a room's
  live availability for chosen dates, book it, and manage (or cancel) their
  reservations.
- **Admins/hotel staff** — publish hotels and room types with nightly rates,
  and view booking/revenue/occupancy analytics across the whole portfolio.

## 2. Objectives

1. Let guests find a bookable room fast: search, city filter, sort by name
   or price.
2. Guarantee no double-booking — availability is re-checked server-side at
   the moment of booking, not just at search time.
3. Give guests a clear, permanent record of each reservation (confirmation
   code, dates, price) they can reference or cancel.
4. Let admins publish new properties and room inventory without touching
   the database directly.
5. Give admins a reporting view: revenue, occupancy, and most-booked hotels.
6. Secure all write actions and admin-only views behind authentication and
   role checks.

## 3. Architecture

```
┌──────────────────┐        HTTPS/JSON        ┌───────────────────────┐        SQL        ┌─────────────────┐
│  React (Vite)      │ ───────────────────────▶ │  Express REST API      │ ─────────────────▶ │  PostgreSQL       │
│  frontend           │ ◀─────────────────────── │  (Node.js)              │ ◀───────────────── │  (via Prisma)     │
│  - React Router     │      JWT in header        │  - auth (JWT)           │      Prisma Client  │  - users          │
│  - Auth Context     │                           │  - role middleware      │                      │  - hotels         │
│  - fetch client      │                           │  - routes/handlers      │                      │  - rooms          │
└──────────────────┘                           └───────────────────────┘                      │  - bookings       │
                                                                                                └─────────────────┘
```

**Request flow example (booking a room):**
1. Guest opens a hotel → `GET /api/hotels/:id` returns its room types.
2. Guest picks dates and searches → `GET /api/rooms?hotelId=&checkIn=&checkOut=`
   filters out any room with an overlapping non-cancelled booking.
3. Guest reserves a room → `POST /api/bookings` **re-validates availability
   server-side** (never trusts the client's earlier search result),
   computes the total price from nights × rate, and generates a unique
   confirmation code.
4. Guest's dashboard reads `GET /api/dashboard/customer` for upcoming/past
   stays; admin's dashboard reads `GET /api/dashboard/admin` for
   portfolio-wide analytics.

## 4. Data model

| Model | Purpose |
|---|---|
| `User` | Account with `role` (`CUSTOMER` / `ADMIN`), bcrypt-hashed password |
| `Hotel` | A property: name, city, address, description |
| `Room` | A room type within a hotel: number, type, price/night, capacity |
| `Booking` | A reservation: dates, guests, total price, status, confirmation code |

Full schema: [`backend/prisma/schema.prisma`](./backend/prisma/schema.prisma).

## 5. API endpoints

All endpoints are prefixed with `/api`. 🔒 = requires `Authorization: Bearer
<token>`. 🔒👑 = additionally requires `role: ADMIN`.

| Method | Path | Description |
|---|---|---|
| POST | `/auth/register` | Create a customer account |
| POST | `/auth/login` | Log in, returns JWT + user |
| GET | `/auth/me` 🔒 | Current user from token |
| GET | `/hotels` | List hotels. Query: `q`, `city`, `sort` (`newest`\|`name`\|`price`) |
| GET | `/hotels/cities` | Distinct city list, for filter UI |
| GET | `/hotels/:id` | Hotel detail with all room types |
| POST | `/hotels` 🔒👑 | Create a hotel |
| PUT | `/hotels/:id` 🔒👑 | Update hotel fields |
| DELETE | `/hotels/:id` 🔒👑 | Delete a hotel |
| GET | `/rooms` | Search rooms. Query: `hotelId`, `type`, `minPrice`, `maxPrice`, `checkIn`, `checkOut`, `sort` |
| GET | `/rooms/:id` | Room detail |
| POST | `/rooms` 🔒👑 | Create a room under a hotel |
| PUT | `/rooms/:id` 🔒👑 | Update a room |
| DELETE | `/rooms/:id` 🔒👑 | Delete a room |
| POST | `/bookings` 🔒 | Create a reservation (server re-checks availability) |
| GET | `/bookings/me` 🔒 | Current user's bookings |
| PATCH | `/bookings/:id/cancel` 🔒 | Cancel own booking (or any, if admin) |
| GET | `/bookings` 🔒👑 | All bookings across the system |
| GET | `/dashboard/customer` 🔒 | Current customer's upcoming/past stays |
| GET | `/dashboard/admin` 🔒👑 | Revenue, occupancy, popular hotels |

## 6. Setup & running locally

### Prerequisites
- Node.js 18+
- A running PostgreSQL instance (local install, or Docker: `docker run --name concierge-db -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=concierge -p 5432:5432 -d postgres`)

### Backend

```bash
cd backend
cp .env.example .env      # edit DATABASE_URL / JWT_SECRET if needed
npm install
npx prisma migrate dev --name init   # creates tables
npm run seed                          # demo admin, guest, 3 hotels, rooms
npm run dev                           # starts on http://localhost:4000
```

Demo accounts created by the seed script:
- Admin: `admin@concierge.dev` / `AdminPass123`
- Guest: `guest@concierge.dev` / `GuestPass123`

### Frontend

```bash
cd frontend
cp .env.example .env      # VITE_API_URL, defaults to http://localhost:4000/api
npm install
npm run dev                # starts on http://localhost:5173
```

Open `http://localhost:5173`, log in with a demo account, or register a new
guest account.

## 7. Project structure

```
concierge/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma     # data models
│   │   └── seed.js           # demo data
│   └── src/
│       ├── config/db.js      # Prisma client
│       ├── middleware/auth.js
│       ├── routes/           # auth, hotel, room, booking, dashboard
│       └── index.js          # Express app entry
└── frontend/
    └── src/
        ├── api/client.js     # fetch wrapper for the REST API
        ├── context/AuthContext.jsx
        ├── components/       # Navbar, HotelCard, BookingTicket, etc.
        ├── pages/             # Home, Hotels, HotelDetail, Dashboard, Login, Register, AdminHotelForm
        └── styles/            # design tokens + layout CSS
```

## 8. Core features mapped to the brief

| Brief requirement | Implementation |
|---|---|
| Authentication & role-based access | JWT auth, `CUSTOMER`/`ADMIN` roles, `authenticate`/`requireRole` middleware, protected frontend routes |
| Search, filtering & sorting | `/hotels` (name/city/sort) and `/rooms` (type/price/date-availability) query params, live in the toolbar UI |
| Dashboard / reporting | Customer view (upcoming/past stays); Admin view (revenue, occupancy rate, most-booked hotels) |

## 9. Known limitations / next steps

- No payment processing — bookings are recorded as `CONFIRMED` immediately.
- Occupancy is calculated as a same-day snapshot rather than a full date
  range, which is adequate for a reporting dashboard demo but would need
  extending for multi-day occupancy charts.
- No pagination on hotel/room lists (fine at seed-data scale).
- Optional deliverables (Docker, automated tests, cloud deployment) are out
  of scope for this submission per the brief's "Optional" section.
