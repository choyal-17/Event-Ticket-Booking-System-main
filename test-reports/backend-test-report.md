# Backend Test Report (MERN Stack — Express + MongoDB)

## Command Executed
```bash
cd backend && npm run test:coverage
```

## Summary
- **Test Suites:** 4 passed, 4 total
- **Tests:** 19 passed, 19 total
- **Coverage:** 89.02% Statements / Lines, 100% Functions, 68.07% Branches
- **Database:** Real MongoDB (`mongodb://127.0.0.1:27017/eventhub_test`)

## Suite Breakdown
- `tests/health.test.js` (3 passed): `/api/health`, CORS headers, 404 JSON error handling.
- `tests/auth.test.js` (6 passed): User registration, duplicate email rejection (`409`), password strength validation (`422`), JWT login, invalid credentials (`401`), protected route authorization (`401`).
- `tests/events.test.js` (5 passed): Admin-only event creation (`201` / `403`), unique `event_code` enforcement on create & update (`409`), upcoming events chronological listing, multi-criteria search (`name`, `venue`, `category`, date range, price range) & invalid range rejection (`400`), admin update, `add-seats`, and delete (`204`).
- `tests/bookings.test.js` (5 passed): Atomic ticket booking with seat decrement and `total_price` calculation, invalid ticket count & oversell rejection without seat mutation, past-event booking rejection, personal bookings retrieval, owner-only pre-event cancellation with seat restoration and double-cancel prevention (`409`).
