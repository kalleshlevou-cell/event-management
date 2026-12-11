# Test Report

## Running the suite

```bash
cd backend
npm install
# Ensure MONGODB_URL_TEST is set in backend/.env (separate Atlas database from dev)
npm test               # 34 integration tests
npm run test:coverage  # with coverage table
```

The suite runs against a dedicated `eventbooking_test` database that is
dropped before every run, so development data is never touched.

---

## Results summary

| Metric | Value |
|---|---|
| Test framework | Jest 29 + ts-jest + Supertest |
| Test suites | 1 passed, 1 total |
| **Tests** | **34 passed, 34 total** |
| Failed | 0 |
| Skipped | 0 |
| Approximate duration | ~15 seconds |

---

## Coverage

```
File                   | % Stmts | % Branch | % Funcs | % Lines | Uncovered
-----------------------|---------|----------|---------|---------|----------
All files              |  79.26  |  54.03   |  95.83  |  80.34  |
 src/                  | 100.00  |  33.33   | 100.00  | 100.00  |
 src/controllers/      |  74.03  |  55.31   | 100.00  |  74.78  | edge error branches
 src/middleware/       |  79.62  |  60.00   |  80.00  |  80.00  | JWT edge cases
 src/models/           |  95.65  |   0.00   | 100.00  | 100.00  |
 src/routes/           | 100.00  | 100.00   | 100.00  | 100.00  |
```

Uncovered lines are defensive error branches (database failures, malformed
JWT edge cases) and the server bootstrap, which is excluded from collection.

---

## Test cases

### Health (1)
| # | Test | Expected |
|---|---|---|
| 1 | GET /api/health returns OK | 200 `{status:"OK"}` |

### Auth (6)
| # | Test | Expected |
|---|---|---|
| 2 | Register a new user | 201 + token |
| 3 | Reject duplicate email | 409 |
| 4 | Reject short password (< 6 chars) | 400 |
| 5 | Login with valid credentials | 200 + token |
| 6 | Reject wrong password | 401 |
| 7 | Block protected endpoints without token | 401 |

### Events (11)
| # | Test | Expected |
|---|---|---|
| 8 | Block non-admin from creating events | 403 |
| 9 | Admin creates event | 201 + event |
| 10 | Reject duplicate event code | 409 |
| 11 | List only upcoming events | 200, all dates in future |
| 12 | Search by name | 200, correct results |
| 13 | Search by category | 200, all matching category |
| 14 | Search by price range | 200, prices within range |
| 15 | Update event (admin) | 200 + updated event |
| 16 | Reject update with duplicate event code | 409 |
| 17 | Add seats (admin) | 200, seatsAvailable increases |
| 18 | Reject invalid seat addition (< 1) | 400 |

### Bookings (9)
| # | Test | Expected |
|---|---|---|
| 19 | Book tickets successfully | 201, totalPrice = price × tickets |
| 20 | Seats decrease after booking | event.seatsAvailable reduced |
| 21 | Reject zero or fractional tickets | 400, seats unchanged |
| 22 | Reject over-capacity booking | 400, seats unchanged |
| 23 | Reject booking a past event | 400 |
| 24 | List my bookings | 200, all belonging to user |
| 25 | Cancel booking + return seats | 200, status=cancelled, seats restored |
| 26 | Reject double-cancellation | 400 |
| 27 | Block another user from cancelling | 403 |

### Event deletion (1)
| # | Test | Expected |
|---|---|---|
| 28 | Admin delete → subsequent GET returns 404 | 200 then 404 |

### Pagination (3)
| # | Test | Expected |
|---|---|---|
| 29 | Page metadata returned with limited results | page/limit/totalPages present |
| 30 | Out-of-range page returns empty list | events: [] |
| 31 | Search results also paginate | limit respected |

### Admin stats (2)
| # | Test | Expected |
|---|---|---|
| 32 | Non-admin blocked | 403 |
| 33 | Admin gets aggregated totals + top events | all numeric fields ≥ 0, topEvents array |

### Rate limiting (1)
| # | Test | Expected |
|---|---|---|
| 34 | Repeated auth requests throttled | 429 within 25 attempts |

---

## TDD red-green-refactor note

The test file was committed in the first backend commit before the
controllers, models, or routes existed — every test was red. The
implementation commit turned all 34 green. The subsequent analytics and
performance commit added 6 new tests (pagination, stats, rate limiting)
using the same red-first pattern.
