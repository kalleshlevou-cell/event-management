# BookIt — Event Ticket Booking System

A full-stack event ticket booking application built as a TDD kata.

- **Backend:** Node.js + TypeScript + Express, Mongoose (MongoDB Atlas), JWT authentication, bcrypt password hashing, express-validator.
- **Frontend:** React 18 (Vite), React Router 6, Tailwind CSS 3, HTML5/CSS3.
- **Tests:** Jest + ts-jest + Supertest integration suite (34 tests, TDD red-green-refactor cycle).

---

## Table of Contents

1. [Features](#features)
2. [Project Structure](#project-structure)
3. [Getting Started](#getting-started)
4. [API Reference](#api-reference)
5. [Business Rules](#business-rules)
6. [TDD Approach](#tdd-approach)
7. [Test Report](#test-report)
8. [Screenshots](#screenshots)
9. [My AI Usage](#my-ai-usage)
10. [Deployment](#deployment)

---

## Features

### Authentication
- Register (`POST /api/auth/register`) and log in (`POST /api/auth/login`).
- JWT bearer tokens (7-day expiry) secure all protected endpoints.
- Two roles: `user` (default) and `admin`. Admin accounts are created via the seed script; the public register endpoint always creates a `user`.

### Events
- Full CRUD for admins: create, update, delete events.
- Public event listing — everyone can browse upcoming events (no login required).
- Authenticated users can search by name, venue, category, date range, and price range.
- Paginated responses with `page`, `limit`, `total`, and `totalPages` metadata.
- Each event has a unique event code, name, venue, category, date/time, ticket price, and seats available.

### Bookings
- Book 1–N tickets for any upcoming event (seats decrease immediately).
- Total price is captured at booking time (ticket price × tickets).
- Cancel your own bookings before the event starts; seats return to the event.
- View all your bookings with status, reference number, and event details.

### Admin console
- Create / edit / delete events, add extra seats.
- Analytics dashboard: event count, confirmed bookings, tickets sold, revenue, and a top-selling events leaderboard (all computed with MongoDB aggregation pipelines).

### Frontend highlights
- Hero banner with live event count and category breakdown.
- Event detail modal — click any card for the full description, availability bar, and countdown timer.
- Live countdown timer on each card (shows days/hrs/min left; turns red under 3 hours).
- Floating toast notification stack (auto-dismiss, dismissable, top-right on desktop).
- My Bookings: stat cards, filter tabs (all / confirmed / cancelled), colour-coded category stripe, booking reference number.
- Show/hide password toggle on all auth forms.
- Back-to-top floating button.
- Shimmer skeleton loaders while fetching.
- Fully responsive — mobile, tablet, and desktop.

### Performance & hardening
- `lean()` reads on all listing endpoints — no Mongoose document hydration overhead.
- Parallel `count` + page-fetch queries for pagination.
- Gzip compression (threshold 1 KB); 64 KB request body cap.
- Fixed-window rate limiter (20 req/min) on login and register — returns HTTP 429.
- Clear `EADDRINUSE` message if the API port is already taken.

---

## Project Structure

```
.
├── backend/
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── authController.ts       register / login
│   │   │   ├── bookingController.ts    book, my bookings, cancel
│   │   │   ├── eventController.ts      CRUD, search, add-seats
│   │   │   └── statsController.ts      admin analytics aggregation
│   │   ├── middleware/
│   │   │   ├── auth.ts                 authenticate, optionalAuth, requireAdmin
│   │   │   └── rateLimit.ts            fixed-window limiter
│   │   ├── models/
│   │   │   ├── User.ts
│   │   │   ├── Event.ts
│   │   │   └── Booking.ts
│   │   ├── routes/
│   │   │   ├── auth.ts
│   │   │   ├── events.ts
│   │   │   ├── bookings.ts
│   │   │   └── stats.ts
│   │   ├── __tests__/
│   │   │   └── api.test.ts             34 Supertest integration tests
│   │   ├── db.ts                       MongoDB connection helper
│   │   ├── seed.ts                     demo admin, user, and 5 events
│   │   └── index.ts                    Express app bootstrap
│   ├── .env.example
│   ├── package.json
│   └── tsconfig.json
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuthPages.jsx           Login + Register with show/hide password
│   │   │   ├── BackToTop.jsx           floating scroll-to-top button
│   │   │   ├── BookingModal.jsx        ticket stepper + live total
│   │   │   ├── Countdown.jsx           live countdown timer
│   │   │   ├── EventCard.jsx           card with countdown + detail trigger
│   │   │   ├── EventDetailModal.jsx    full event detail overlay
│   │   │   ├── Navbar.jsx
│   │   │   └── Toast.jsx               floating toast stack + context
│   │   ├── pages/
│   │   │   ├── AdminPage.jsx           analytics + event management
│   │   │   ├── EventsPage.jsx          hero + search/filter + grid
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MyBookingsPage.jsx      stats + filter tabs + bookings
│   │   │   └── RegisterPage.jsx
│   │   ├── api.js                      fetch wrapper with auth + error handling
│   │   ├── App.jsx                     auth context + routing
│   │   └── index.css                   Tailwind + component utility classes
│   ├── index.html
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.js                  dev proxy → localhost:5000
│
├── docs/
│   └── test-report.md
├── prompts/
│   └── kiro-session-1.md               complete AI chat history
├── start-all.ps1                       one-command startup (Windows)
└── README.md
```

---

## Getting Started

**Prerequisites:** Node.js 18 or later, npm 9 or later.

### 1 — Backend

```bash
cd backend
npm install
cp .env.example .env
# Edit .env: set MONGODB_URL and MONGODB_URL_TEST to your Atlas connection string
npm run seed       # creates admin@eventbooking.com / admin123, user@eventbooking.com / user123, and 5 demo events
npm run dev        # starts on http://localhost:5000
```

**Environment variables** (`backend/.env.example`):

| Variable | Purpose |
|---|---|
| `MONGODB_URL` | Atlas connection string for development |
| `MONGODB_URL_TEST` | Separate Atlas (or local) string used by Jest — prevents tests from touching dev data |
| `JWT_SECRET` | Long random string for signing tokens |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `PORT` | API port (default `5000`) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Admin credentials created by `npm run seed` |

### 2 — Frontend

```bash
cd frontend
npm install
npm run dev        # opens on http://localhost:5173
```

The Vite dev server proxies all `/api` requests to `http://localhost:5000` — no CORS configuration needed in development.

### One-command startup (Windows PowerShell)

```powershell
.\start-all.ps1
```

Installs dependencies when missing, then opens both servers in separate windows.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Admin | `admin@eventbooking.com` | `admin123` |
| User | `user@eventbooking.com` | `user123` |

---

## API Reference

### Auth (public)

| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/auth/register` | `{name, email, password}` | Register (always creates `user` role) |
| POST | `/api/auth/login` | `{email, password}` | Login — returns JWT |

### Events

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/events` | public | List upcoming events (paginated) |
| GET | `/api/events/search` | public | Search by name, venue, category, date range, price range |
| GET | `/api/events/:id` | public | Single event |
| POST | `/api/events` | admin | Create event |
| PUT | `/api/events/:id` | admin | Update event |
| DELETE | `/api/events/:id` | admin | Delete event |
| POST | `/api/events/:id/add-seats` | admin | Add seats `{seats: 50}` |
| POST | `/api/events/:id/book` | user | Book tickets `{tickets: 2}` |

### Bookings

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/bookings/me` | user | List my bookings |
| POST | `/api/bookings/:id/cancel` | user | Cancel a booking |

### Admin analytics

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | admin | Aggregated totals + top events |

---

## Business Rules

| Rule | Behaviour |
|---|---|
| Unique event code | 409 on create or update if code already exists |
| Ticket count | Must be a whole number ≥ 1 and ≤ seats available; 400 otherwise, seats unchanged |
| No past events | 400 if event date/time has already passed |
| Booking record | Stores user, event, tickets, total price (price at booking time), booked-at timestamp, status |
| Cancellation | Owner only; only before event starts; marks cancelled and returns seats; 400 on second cancel attempt |

---

## TDD Approach

The integration test suite in `backend/src/__tests__/api.test.ts` was written **before** the controllers and models. The development cycle followed the standard red-green-refactor pattern:

1. **Red** — the full test suite (34 cases covering auth, events, bookings, pagination, admin stats, and rate limiting) was committed first. All tests failed because the implementation did not exist yet.
2. **Green** — controllers, models, middleware, and routes were implemented one domain at a time until every test passed.
3. **Refactor** — lean queries, parallel fetches, compression, rate limiting, and the `optionalAuth` middleware for public event reads were added in a separate commit without changing the observable behaviour tested by the suite.

The commit history narrates this progression:

```
899d613  feat: backend API — test suite written first, then implementation
9d99859  feat: React + Tailwind frontend
b36c388  feat: admin analytics + pagination + performance hardening
...
```

---

## Test Report

```
Test Suites: 1 passed, 1 total
Tests:       34 passed, 34 total
Snapshots:   0 total
Time:        ~15 s
```

**Coverage:**

```
File                | % Stmts | % Branch | % Funcs | % Lines
--------------------|---------|----------|---------|--------
All files           |  79.26  |  54.03   |  95.83  |  80.34
 src/controllers    |  74.03  |  55.31   | 100.00  |  74.78
 src/middleware     |  79.62  |  60.00   |  80.00  |  80.00
 src/models         |  95.65  |   0.00   | 100.00  | 100.00
 src/routes         | 100.00  | 100.00   | 100.00  | 100.00
```

Full details: [docs/test-report.md](docs/test-report.md)

Run the suite yourself:

```bash
cd backend
npm test               # 34 tests
npm run test:coverage  # with coverage table
```

---

## Screenshots

> Add PNG screenshots to a `screenshots/` folder and update the paths below before submitting.

| Screen | File |
|---|---|
| Events dashboard (hero + grid) | `screenshots/01-events-dashboard.png` |
| Event detail modal | `screenshots/02-event-detail.png` |
| Booking modal | `screenshots/03-booking-modal.png` |
| My Bookings page | `screenshots/04-my-bookings.png` |
| Admin console (analytics + form) | `screenshots/05-admin-console.png` |
| Login page | `screenshots/06-login.png` |
| Register page | `screenshots/07-register.png` |

---

## My AI Usage

**Tool used:** Kiro — an AI coding agent built into the Kiro IDE, powered by a Claude-class model.

### What I used it for

| Task | How |
|---|---|
| Project scaffolding | Asked the agent to generate the Express + TypeScript skeleton (tsconfig, Jest config, package.json, folder structure) so I could focus on domain logic rather than boilerplate. |
| Test-first drafting | Described the business rules in plain English; the agent drafted the full 34-case Supertest integration suite. I reviewed every test case against the spec before running any of them. |
| Debugging | Two hard failures: (1) a Jest/ts-jest `esModuleInterop` incompatibility with dotenv — diagnosed and fixed by switching to an inline transform config; (2) Node's DNS resolver refusing the MongoDB Atlas SRV record in a sandboxed environment — fixed by switching to the standard replica-set connection string using manually resolved SRV/TXT records. |
| Frontend UI | Provided functional requirements for each page; the agent generated the component tree, Tailwind class structure, and state management. I refined the booking flow edge cases (disabled Book button states, sold-out/past detection, seat capacity checking in the modal) and all the accessibility attributes. |
| Performance layer | Requested lean queries, parallel count + page fetches, gzip compression, and a custom rate limiter — described what each one should do and reviewed the implementation. |
| New features | Countdown timer, detail modal, toast stack, booking stats, and the admin analytics aggregation pipeline were specified by me and implemented by the agent, then reviewed for correctness. |

### Reflection

AI compressed boilerplate and test enumeration from days to hours. The key discipline was treating every generated file as a code-review candidate: I read each one, verified the business rules against the spec, removed the ability to self-promote to admin via the public register endpoint, split the DB connection helper out of the server bootstrap, and tightened error messages throughout. The agent is excellent at breadth and speed; correctness still required human judgment on the domain rules.

---

## Deployment (optional)

**Frontend** — `npm run build` in `frontend/` produces a static `dist/` folder that deploys directly to Vercel or Netlify. Set the `VITE_API_URL` env var (or update `vite.config.js`) to point at your deployed backend.

**Backend** — Any Node.js host (Render, Railway, Fly.io, AWS EC2). Set all env vars from `.env.example`, then:

```bash
npm run build   # compiles TypeScript to dist/
npm start       # runs dist/index.js
```
