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
git clone <your-repo-url>
cd Event-Ticket-Booking-System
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

## API Endpoint Summary

| Method | Path | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Health and SQLite connectivity check |
| `POST` | `/api/auth/register` | Public | Register a `user` account (`201`) |
| `POST` | `/api/auth/login` | Public | Authenticate and receive JWT (`200`) |
| `POST` | `/api/events` | Admin | Create event (`201`) |
| `GET` | `/api/events` | Authenticated | List upcoming events (`200`) |
| `GET` | `/api/events/search` | Authenticated | Search/filter upcoming events (`200`) |
| `PUT` | `/api/events/{event_id}` | Admin | Update event (`200`) |
| `DELETE` | `/api/events/{event_id}` | Admin | Delete event without bookings (`204`) |
| `POST` | `/api/events/{event_id}/add-seats` | Admin | Atomically add seats (`200`) |
| `POST` | `/api/events/{event_id}/book` | Authenticated | Atomically book tickets (`201`) |
| `GET` | `/api/bookings/me` | Authenticated | Personal booking history (`200`) |
| `POST` | `/api/bookings/{booking_id}/cancel` | Owner (JWT) | Atomically cancel booking & restore seats (`200`) |

---

## Testing & Results

- **Backend (from `backend/`, requires local MongoDB running):**
  ```bash
  npm test
  npm run test:coverage
  ```
- **Frontend (from `frontend/`):**
  ```bash
  npm run lint
  npm run test:coverage
  npm run build
  ```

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

## Known Limitations

- SQLite is used for local persistence; for high-scale multi-instance production deployments, PostgreSQL is recommended.
- Automated headless browser E2E execution was blocked in this environment because Chrome remote debugging (`DevToolsActivePort`) was unavailable; end-to-end flows were verified manually by the developer in the browser.

---

## My AI Usage

- **Google Antigravity** was used for code implementation, test generation, debugging, refactoring, and running automated verification commands.
- **ChatGPT** was used for assessment planning, phased development prompts, architectural guidance, code review checklists, and manual testing guidance.
- **Developer Oversight & Verification:** The developer manually tested the live website in the browser (15 verified checks), reviewed outputs, approved each development phase, and verified application behavior.
- **Why Review & Verification Mattered:** All AI-generated code required careful review and verification. For example, during Phase 9 browser testing, the frontend rendered a blank page because `main.jsx` lacked `<BrowserRouter>`—existing Vitest component tests had missed this because they supplied their own `<MemoryRouter>` wrappers. Adding an entry-point regression test (`entrypoint.test.jsx`) and wrapping `main.jsx` in `<BrowserRouter>` resolved the issue.
### Personal Reflection

Developing EventHub with AI assistance helped me understand the importance of structured development, Test-Driven Development, and continuous verification.

I used AI tools to break down complex requirements into smaller tasks, understand implementation approaches, generate test cases, debug issues, and improve code quality.

One important learning experience was identifying the missing BrowserRouter configuration even though the automated component tests passed. This demonstrated the importance of manual browser testing alongside automated testing.

Through this project, I gained practical exposure to REST APIs, JWT authentication, role-based authorization, database transactions, concurrency handling, and responsive frontend development.

AI improved my productivity and learning, but I also understood the importance of reviewing its outputs and verifying application behavior rather than blindly accepting generated solutions.
- **Commit Attribution:** Every AI-assisted commit includes `Co-authored-by:` trailers for both `Google Antigravity` and `ChatGPT` with genuine Red-Green-Refactor commit history.
- **Conversation Histories:** Complete AI conversation histories will be stored in `prompts/chatgpt-conversation.md` and `prompts/antigravity-conversation.md`.
