# Hotel Management System

A web app for hotel staff to manage rooms, guests and bookings.

**Status:** backend in progress, dashboard UI coming next.

## Features

- Google sign-in for invited staff only
- Admin and receptionist roles
- Rooms, guests and staff invites
- Bookings, check-in, check-out and cancellation
- Double bookings blocked by the database
- Audit log of sign-ins and changes

## Stack

Node.js, TypeScript, Express 5, PostgreSQL, Prisma 7, Zod, Docker.
Planned UI: React and Tailwind CSS.

## Setup

You need Node.js 26, Docker and a Google OAuth web client.
Add this redirect URI to the client:
`http://localhost:4000/api/auth/google/callback`

```bash
cp .env.example .env    # then fill in the values
docker compose up -d --wait
cd server
npm ci
npx prisma migrate deploy
npx prisma generate
npm run seed
npm run dev
```

Use the same password in `POSTGRES_PASSWORD` and `DATABASE_URL`.
Create `SESSION_SECRET` with `openssl rand -hex 32`.

Sign in at http://localhost:4000/api/auth/google.
Test emails appear at http://localhost:8025.

## API

| Route | Actions | Access |
| --- | --- | --- |
| `/api/auth` | `google`, `me`, `logout` | Sign-in |
| `/api/rooms` | List, mark ready | Staff |
| `/api/rooms` | Add, edit, delete | Admin |
| `/api/guests` | List, search, add, edit | Staff |
| `/api/bookings` | List, add, cancel, check in, check out | Staff |
| `/api/dashboard` | Daily summary | Staff |
| `/api/staff` | List, invite, enable, disable | Admin |

## Test

```bash
cd server
npx tsx scripts/test-booking.ts
```

## Security

- No passwords stored
- HttpOnly session cookies and Origin checks
- Roles checked on the server
- Input validated with Zod
- Secrets kept in `.env`, never in git
