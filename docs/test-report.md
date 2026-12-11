# Test Report

## How to run

```bash
cd backend
npm install
npm test            # full integration suite
npm run test:coverage   # with coverage table
```

The suite runs against the configured MongoDB Atlas cluster but uses a dedicated
`eventbooking_test` database that is dropped before every run, so real data is
never touched.

## Result summary

- **Test framework:** Jest + ts-jest + Supertest
- **Suites:** 1 passed, 1 total
- **Tests:** 34 passed, 34 total (0 failed, 0 skipped)
- **Duration:** ~15 seconds

### Coverage

```
File                | % Stmts | % Branch | % Funcs | % Lines |
-------------------|---------|----------|---------|---------|
All files           |  79.26  |  54.03   |  95.83  |  80.34  |
 src                | 100.00  |  33.33   | 100.00  | 100.00  |
 src/controllers    |  74.03  |  55.31   | 100.00  |  74.78  |
 src/middleware     |  79.62  |  60.00   |  80.00  |  80.00  |
 src/models         |  95.65  |   0.00   | 100.00  | 100.00  |
 src/routes         | 100.00  | 100.00   | 100.00  | 100.00  |
```

Uncovered lines are mostly defensive error branches (database failures, malformed
JWT edge cases) and the server bootstrap file, which is intentionally excluded.

## What the tests cover

**Auth (6 tests)** — successful registration, duplicate email rejection (409),
short-password validation (400), successful login, wrong-password rejection
(401), and blocking protected endpoints without a token (401).

**Events (10 tests)** — non-admin create blocked (403), admin create, duplicate
event code rejection (409), upcoming-only listing, search by free-text name,
search by category, search by price range, update, update-to-duplicate-code
rejection (409), add seats, and invalid seat additions rejected (400).

**Bookings (9 tests)** — successful booking with total price = ticket price ×
tickets, seats decremented after booking, zero/fractional ticket rejection
(400), over-capacity rejection (400), past-event booking rejection (400),
"my bookings" listing, cancellation returning seats, double-cancellation
rejection (400), and another user being blocked from cancelling someone else's
booking (403).

**Event deletion (1 test)** — admin delete followed by 404 on read.

**Pagination (3 tests)** — limited page responses carry page/limit/totalPages
metadata, out-of-range pages return an empty list, and search endpoints
paginate identically.

**Admin stats (2 tests)** — non-admin access is blocked (403), and admins
receive aggregated totals (events, users, bookings, tickets sold, revenue)
plus a top-events ranking built from confirmed bookings.

**Rate limiting (1 test)** — repeated registration attempts from one client
are eventually throttled with HTTP 429.

**Health (1 test)** — API responds with OK.

Plus a manual end-to-end smoke run against the live dev server confirmed:
login, listing 5 seeded events, booking 2 tickets (total price correct),
listing "my bookings", cancelling with seats restored, search hits, duplicate
event code 409, invalid ticket count 400, and missing token 401.

## TDD note

The integration suite above was written before the controllers and models were
implemented, then each failing case was made green in order. The commit history
records the suite and the implementation that satisfies it.
