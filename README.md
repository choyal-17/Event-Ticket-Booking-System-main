# EventHub — Event Ticket Booking System

EventHub is a full-stack Event Ticket Booking System built for the Incubyte Software Craftsperson Apprenticeship assessment. It enables users to register, authenticate, search upcoming events, book tickets atomically, manage personal bookings, and cancel reservations, while providing administrators with role-protected event and seat-inventory management.

---

## Project Objectives

- Build a clean, maintainable, full-stack web application using **Test-Driven Development (Red-Green-Refactor)**.
- Prevent ticket overselling and lost updates under concurrent booking, cancellation, and admin inventory operations.
- Enforce strict **Role-Based Access Control (RBAC)** and secure authentication using Argon2 password hashing and JWTs.
- Preserve exact monetary precision (`Decimal` / integer minor units) and consistent UTC date-time handling.

---

## Main Features

### Normal User Capabilities
- Register an account (`user` role enforced server-side) and sign in with JWT authentication.
- Browse all upcoming events (`GET /api/events`) with real-time seat availability and sold-out/started states.
- Search and filter upcoming events (`GET /api/events/search`) by name, venue, category, date range, and price range.
- Book one or more tickets (`POST /api/events/{id}/book`) with server-side price calculation and atomic seat decrement.
- View personal booking history (`GET /api/bookings/me`) showing confirmed and cancelled reservations.
- Cancel confirmed upcoming bookings (`POST /api/bookings/{id}/cancel`) with automatic atomic seat restoration.

### Administrator Capabilities
- Securely provision admin accounts via a CLI script (`app.scripts.create_admin`) using `getpass` (no public admin signup).
- Create, update, and delete events (`POST /api/events`, `PUT /api/events/{id}`, `DELETE /api/events/{id}`).
- Atomically add seats to existing events (`POST /api/events/{id}/add-seats`).
- Protected against deleting events with booking history (`409 Conflict`) or overwriting `available_seats` via `PUT` once bookings exist.

---

## Technology Stack

- **Frontend:** React 18, Vite 6, Tailwind CSS 3, React Router DOM 6, Fetch API, HTML5, CSS3
- **Backend:** Node.js, Express 4
- **Database:** MongoDB with Mongoose 8 ODM
- **Authentication:** JSON Web Tokens (`jsonwebtoken`, `HS256`) + `bcryptjs`
- **Testing & Linting:** Jest, Supertest, Vitest, React Testing Library, ESLint

---

## System Architecture & Database Design

- **Layered Backend (`backend/src/`):**
  - `routes/`: HTTP route handlers (`authRoutes.js`, `eventRoutes.js`, `bookingRoutes.js`)
  - `services/`: Business logic and atomic MongoDB operations (`authService.js`, `eventService.js`, `bookingService.js`)
  - `models/`: Mongoose schemas (`User.js`, `Event.js`, `Booking.js`)
  - `middleware/`: Reusable JWT authentication, admin RBAC, and global error handling (`auth.js`, `errorHandler.js`)
  - `config/`: Environment variables and MongoDB connection helpers (`env.js`, `db.js`)
- **Database Collections & Relationships:**
  - `users`: `_id` (ObjectId), `name`, `email` (unique, normalized), `passwordHash`, `role` (`user`/`admin`), `createdAt`, `updatedAt`
  - `events`: `_id` (ObjectId), `event_code` (unique), `name`, `venue`, `category`, `date_time` (Date), `ticket_price` (Number), `available_seats` (Integer `>= 0`), `createdAt`, `updatedAt`
  - `bookings`: `_id` (ObjectId), `user` (ObjectId ref → `User`), `event` (ObjectId ref → `Event`), `tickets` (Integer `>= 1`), `total_price` (Number), `booking_time` (Date), `status` (`confirmed` / `cancelled`)

---

## Project Folder Structure

```text
Event-Ticket-Booking-System/
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── jest.config.js
│   ├── package.json
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/{db.js,env.js}
│   │   ├── middleware/{auth.js,errorHandler.js}
│   │   ├── models/{Booking.js,Event.js,User.js}
│   │   ├── routes/{authRoutes.js,bookingRoutes.js,eventRoutes.js}
│   │   ├── scripts/seedAdmin.js
│   │   ├── services/{authService.js,bookingService.js,eventService.js}
│   │   └── utils/errors.js
│   └── tests/
├── frontend/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── package-lock.json
│   ├── public/favicon.svg
│   └── src/
│       ├── components/
│       ├── context/
│       ├── hooks/
│       ├── layouts/
│       ├── pages/
│       ├── services/api.js
│       ├── tests/
│       └── utils/format.js
├── prompts/
├── screenshots/
└── test-reports/
```

---

## Prerequisites & Local Setup

- **Node.js** 20+ and **npm** 10+
- **MongoDB** 6+ running locally (`mongodb://127.0.0.1:27017`) or a MongoDB Atlas URI
- **Git**

### 1. Clone the Repository
```bash
git clone https://github.com/choyal-17/Event-Ticket-Booking-System-main.git
cd Event-Ticket-Booking-System-main
```

### 2. Backend Setup (Express + MongoDB)
```bash
cd backend
npm install
cp .env.example .env
```
Update `JWT_SECRET` and `MONGODB_URI` in `backend/.env` as needed.

### 3. Create an Admin Account
```bash
cd backend
npm run seed:admin
```
You can customize credentials via `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `ADMIN_NAME` environment variables.

### 4. Frontend Setup (React + Tailwind)
```bash
cd frontend
npm install
cp .env.example .env
```

### 5. Run Both Servers
- **Backend (from `backend/`):**
  ```bash
  npm run dev
  ```
- **Frontend (from `frontend/`):**
  ```bash
  npm run dev -- --host 127.0.0.1 --port 5173
  ```
- **URLs:**
  - EventHub App: `http://127.0.0.1:5173/`
  - Express API Health Check: `http://127.0.0.1:8000/api/health`

---

## Business Rules

- **Unique Event Code:** No two events may share an `event_code`. Creating or updating an event with an existing code is rejected with `409 Conflict`.
- **Ticket Count Validation:** Ticket count must be a whole number of at least `1` and must not exceed `available_seats`. Invalid requests are rejected without modifying seat inventory.
- **No Past Events:** Events whose `date_time` has already passed cannot be booked.
- **Booking Record:** Every confirmed booking stores `user`, `event`, `tickets`, `total_price` (`ticket_price * tickets` at booking time), `booking_time`, and `status` (`confirmed` or `cancelled`).
- **Cancellation:** Only the user who created a booking can cancel it, and only before the event starts. Cancellation marks the booking as `cancelled`, restores its tickets to `available_seats`, and prevents double cancellation (`409 Conflict`).

---

## API Endpoint Summary

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health and MERN stack status check (`200`) |
| `POST` | `/api/auth/register` | Public | Register a `user` account (`201`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT (`200`) |
| `POST` | `/api/events` | Admin | Create event (`201`) |
| `GET` | `/api/events` | Authenticated | List upcoming events (`200`) |
| `GET` | `/api/events/search` | Authenticated | Search/filter upcoming events (`200`) |
| `PUT` | `/api/events/:id` | Admin | Update event (`200`) |
| `DELETE` | `/api/events/:id` | Admin | Delete event and associated bookings (`204`) |
| `POST` | `/api/events/:id/add-seats` | Admin | Atomically add seats (`200`) |
| `POST` | `/api/events/:id/book` | Authenticated | Atomically book tickets (`201`) |
| `GET` | `/api/bookings/me` | Authenticated | Personal booking history (`200`) |
| `POST` | `/api/bookings/:id/cancel` | Owner (JWT) | Atomically cancel booking & restore seats (`200`) |

---

## Testing & Results

- **Backend (from `backend/`, requires local MongoDB running):**
  ```bash
  npm test
  npm run test:coverage
  ```
  - **Result:** `4 test suites passed, 19/19 tests passed` (`89.02%` statement/line coverage, `100%` function coverage) against real MongoDB (`127.0.0.1:27017`). See [test-reports/backend-test-report.md](test-reports/backend-test-report.md).
- **Frontend (from `frontend/`):**
  ```bash
  npm run lint
  npm test
  npm run build
  ```
  - **Result:** `4 test files passed, 16/16 tests passed`, ESLint `0` errors/warnings, and Vite production build succeeded (`dist/`). See [test-reports/frontend-test-report.md](test-reports/frontend-test-report.md).

---

## Screenshots

### Authentication
**Login Page**
![Login Page](screenshots/login.png)

**Registration Page**
![Registration Page](screenshots/register.png)

### User Workflows
**Events Dashboard**
![Events Dashboard](screenshots/event.png)

**Ticket Booking Modal**
![Book Event Modal](screenshots/bookevent.png)

**My Bookings**
![My Bookings](screenshots/mybookings.png)

### Admin Workflows
**Admin Dashboard**
![Admin Dashboard](screenshots/admindashboard.png)

**Create Event Modal**
![Create Event Modal](screenshots/createevent.png)

---

## My AI Usage

- **AI Tools Used:** **Google Antigravity** (coding agent) and **ChatGPT**.
- **How I Used Them:**
  - Used Google Antigravity to convert the backend to the MERN stack (Node.js, Express, Mongoose/MongoDB), implement atomic seat booking/cancellation logic, write Jest + Supertest integration tests, refine the React + Tailwind UI to a warm neutral palette, and capture live UI screenshots.
  - Used ChatGPT for initial requirements breakdown, API design brainstorming, and architectural review checklists.
- **Reflection on Impact:**
  - AI significantly accelerated boilerplate generation, test creation, and UI iteration while enforcing clean separation of routes, services, and models.
  - Reviewing and running automated tests (`Jest` + `Vitest`) alongside live browser checks caught integration details (such as Vite IPv4/IPv6 binding and route paths) and reinforced the importance of verifying every generated change end-to-end.
- **Commit Attribution & Chat Logs:** All AI-assisted commits include `Co-authored-by:` trailers, and raw conversation exports are stored in `prompts/`.
