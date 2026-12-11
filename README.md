# BookIt — Event Ticket Booking System

A full-stack event ticket booking application: a RESTful API backed by MongoDB
Atlas, and a responsive React + Tailwind single-page frontend for browsing,
searching, booking and managing event tickets.

- **Backend:** Node.js + TypeScript + Express, Mongoose (MongoDB Atlas), JWT
  authentication, bcrypt password hashing, express-validator request validation.
- **Frontend:** React 18 (Vite), React Router, Tailwind CSS 3, HTML5/CSS3.
- **Tests:** Jest + ts-jest + Supertest integration suite (28 tests) run
  against a dedicated test database.

## Features

### Authentication
- Register (`POST /api/auth/register`) and log in (`POST /api/auth/login`).
- JWT bearer tokens secure all event and booking endpoints.
- Roles: `user` and `admin`. Admin-only routes return 403 for regular users.

### Events (protected)
- `POST /api/events` — create an event (admin only).
- `GET /api/events` — list all upcoming events (past events excluded).
- `GET /api/events/search` — search by free text (name/venue/description),
  category, date range and price range.
- `GET /api/events/:id` — single event.
- `PUT /api/events/:id` — update details (admin only).
- `DELETE /api/events/:id` — delete (admin only).
- `POST /api/events/:id/add-seats` — add seats (admin only).
- `GET /api/admin/stats` — aggregated analytics for the admin console
  (admin only): totals for events, users, bookings, tickets sold and
  revenue, plus a top-events ranking computed with MongoDB aggregation
  pipelines on the server, so no documents are shipped to the client.

Event listing and search responses are paginated (`?page=&limit=`, capped at
100 per page) and include `page`, `limit`, `total` and `totalPages` metadata.

Each event carries a unique event code, name, venue, category, date/time,
ticket price and seats available.

### Bookings (protected)
- `POST /api/events/:id/book` — book `{ "tickets": 2 }`; seats available drop
  by that amount and the booking stores the total price at booking time.
- `GET /api/bookings/me` — the logged-in user's bookings.
- `POST /api/bookings/:id/cancel` — cancel a booking; tickets return to the
  event's seats available.

### Business rules enforced by the API
- Duplicate event codes are rejected with a clear 409 on create and update.
- Ticket counts must be whole numbers of at least 1 and cannot exceed seats
  available; invalid requests return 400 and seats are unchanged.
- Past events cannot be booked.
- Only the booking's owner can cancel it, and only before the event starts;
  a booking cannot be cancelled twice.

### Frontend
- Registration and login screens with inline validation and error surfacing.
- Dark, gradient dashboard of upcoming events with category badges, seat
  availability bars and per-ticket prices.
- Search panel: free text, category, date range and price range filters.
- Booking modal with ticket stepper and live total price; the Book button is
  disabled for sold-out or already-started events.
- "My Bookings" page with status badges and a Cancel button where cancellation
  is still allowed.
- Admin console: create/update/delete events and add seats, with edit form
  prefilling and duplicate-code errors surfaced inline.
- Admin analytics: cards for upcoming events, confirmed bookings, tickets
  sold, revenue and registered users, plus a top-selling events ranking fed
  by the aggregated stats endpoint.
- Paginated event browsing with Prev/Next controls on the dashboard and in
  search results.

### Performance and hardening
- Read endpoints use Mongoose `lean()` queries, so listings return plain
  objects instead of hydrated documents.
- List and search queries run their count and page fetch in parallel with
  `skip`/`limit` pagination instead of loading whole collections.
- Responses over 1KB are gzip-compressed; request bodies are capped at 64KB.
- Login and registration are rate limited (20 requests/minute per client)
  and return HTTP 429 when throttled.

## Getting started

Prerequisites: Node.js 18+ and npm.

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # then edit MONGODB_URL and JWT_SECRET
npm run seed              # optional: admin, demo user and 5 demo events
npm run dev               # starts on http://localhost:5000
```

Environment variables (see `backend/.env.example`):

| Variable | Purpose |
| --- | --- |
| `MONGODB_URL` | MongoDB connection string (Atlas SRV or standard) |
| `MONGODB_URL_TEST` | Optional separate connection string used by Jest |
| `JWT_SECRET` | Signing secret for auth tokens |
| `JWT_EXPIRES_IN` | Token lifetime, e.g. `7d` |
| `PORT` | API port (default 5000) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Credentials created by `npm run seed` |

The Vite dev server proxies `/api` to `http://localhost:5000`, so no CORS
tweaks are needed in development.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev               # opens on http://localhost:5173
```

### One-command startup (Windows)

From the repository root in PowerShell:

```powershell
.\start-all.ps1
```

This installs dependencies if missing and starts both servers. The frontend
depends on the backend being reachable; if the API is down, the UI shows a
banner explaining how to start it instead of failing silently.

### 3. Demo accounts (created by the seed script)

| Role | Email | Password |
| --- | --- | --- |
| Admin | `admin@eventbooking.com` | `admin123` |
| User | `user@eventbooking.com` | `user123` |

### 4. Tests

```bash
cd backend
npm test                  # 28 integration tests
npm run test:coverage     # with coverage table
```

Tests run against a dedicated `eventbooking_test` database that is dropped
before each run; development data is never modified. Full results and the
coverage table live in [docs/test-report.md](docs/test-report.md).

## Project structure

```
backend/
  src/
    controllers/    auth, event, booking and stats request handlers
    middleware/     JWT authentication, admin role guard, rate limiter
    models/          Mongoose schemas: User, Event, Booking
    routes/          Express routers (auth, events, bookings, stats)
    __tests__/       Jest + Supertest integration suite
    db.ts            connection helper (test/dev database split)
    seed.ts          demo admin, user and events
    index.ts         app bootstrap, CORS, routes, error handlers
frontend/
  src/
    api.js           fetch wrapper with auth header and error normalisation
    App.jsx          routing and auth context
    components/      Navbar, EventCard, BookingModal, auth screens
    pages/           EventsPage, MyBookingsPage, AdminPage
docs/
    test-report.md
prompts/
    ...              AI chat history (see below)
```

## Screenshots

Run the app locally (`npm run dev` in both folders) and log in with the demo
accounts to capture:

1. **Events dashboard** — hero header, search/filter panel and the event grid
   with category badges and seat-availability progress bars.
2. **Booking modal** — ticket stepper with live total price for the selected
   event.
3. **My Bookings** — booking list with confirmed/cancelled badges and the
   Cancel button on cancellable rows.
4. **Admin console** — create/edit event form and the manageable event list
   with Add seats / Edit / Delete actions.
5. **Login screen** — demo credential hints shown under the form.

*(Place captured PNG files in a `screenshots/` folder and reference them here
before submitting.)*

## My AI Usage

**Tools used:** Kiro (an AI coding agent) inside the Kiro IDE, powered by
Claude-class models.

**How I used it:**

- **Project scaffolding and boilerplate.** I asked the AI agent to set up the
  Express + TypeScript backend and the Vite + React + Tailwind frontend,
  including `tsconfig`, Jest configuration and dependency installation. It
  generated the initial skeletons for models, controllers, routes and
  middleware, which I then reviewed and adjusted.
- **Test-first drafting.** I described the business rules (unique event codes,
  whole-number ticket counts, no past-event booking, owner-only cancellation,
  double-cancel rejection) and had the agent draft the Supertest integration
  suite before the implementation was complete, then worked through the red to
  green cycle.
- **Debugging.** Two issues were diagnosed with the agent's help: a Jest/ts-jest
  configuration problem that broke ES-module interop for `dotenv`, and a
  MongoDB Atlas SRV DNS lookup that Node's resolver refused in my sandbox,
  which was fixed by switching to a standard replica-set connection string.
- **Frontend UI.** The dashboard layout, booking modal, admin console and
  Tailwind component classes were generated from my functional requirements,
  then refined for responsiveness and disabled-state behaviour.

**Reflection:** AI compressed the mechanical parts of this kata — boilerplate,
configuration, wiring and exhaustive test-case enumeration — into a fraction of
the usual time, which let me spend most of my effort reviewing business-rule
correctness and the end-to-end booking flow. I treated every generated file as
a proposal: I read each one, tightened validation and error messages, split the
database connection helper out of the server bootstrap so the seed script would
not start a listener, and removed the ability to self-promote to admin through
the public register endpoint. The main lesson: AI is excellent at breadth and
speed, but correctness still depends on a human verifying the rules against the
specification.

Raw conversation history for this assessment is stored unchanged in
`prompts/` at the repository root.

## Deployment (optional)

The frontend builds with `npm run build` in `frontend/` (static `dist/`), so it
deploys directly to Vercel or Netlify with the `/api` proxy replaced by the
deployed backend URL. The backend deploys to any Node host (Render, Railway,
AWS) with `npm run build && npm start` and its environment variables set.
