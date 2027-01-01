# SkillConnect — Freelancing Marketplace

A complete, full-stack **MERN** freelancing marketplace web application connecting clients who need projects completed with skilled independent freelancers.

**Live Demo:** [https://freelancing-marketplace-2wyd.vercel.app](https://freelancing-marketplace-2wyd.vercel.app)  
**GitHub Repository:** [https://github.com/keerthanakuruba34-coder/Freelancing-marketplace](https://github.com/keerthanakuruba34-coder/Freelancing-marketplace)  
**Deployment:** Vercel Services (Vite frontend + Express serverless API) backed by **MongoDB Atlas**

---

## 1. Project Overview

**SkillConnect** provides an end-to-end hiring workflow built strictly on the MERN stack (**MongoDB, Express.js, React.js, Node.js**). Clients can publish project briefs, compare incoming proposals, hire freelancers, track progress, and leave verified reviews. Freelancers can showcase their profiles, search and filter projects, pitch with custom budgets, and monitor application statuses. Administrators oversee users, projects, and platform statistics from a dedicated console.

## 2. Problem Statement

Finding reliable freelance talent—or discovering well-scoped freelance work—is often fragmented across email threads, chat apps, and spreadsheets. Clients struggle to compare bids consistently, while freelancers lack transparent feedback on whether their applications are pending, accepted, or rejected.

## 3. Objectives

- Build a role-based marketplace supporting **Clients**, **Freelancers**, and **Administrators**.
- Implement secure authentication with **bcrypt** password hashing and **JWT** authorization.
- Provide complete CRUD operations for projects with MongoDB ObjectId relationships.
- Enforce duplicate proposal prevention and automatic project assignment upon accepting a proposal.
- Deliver a responsive, clean, production-inspired React UI across desktop, tablet, and mobile screens.

## 4. Features

### Client
- Secure registration, login, and profile settings.
- Create, edit, delete, and manage status of projects (`Open`, `Assigned`, `In Progress`, `Completed`, `Cancelled`).
- View received proposals filtered by project or status with freelancer rating summaries.
- Accept or reject proposals (accepting automatically marks the project as `Assigned` and rejects competing pending proposals).
- Track hired freelancers and submit star ratings + reviews on completed projects.

### Freelancer
- Build a public profile with skills, experience, hourly rate, bio, and portfolio URL.
- Browse open projects with search by title/keyword, category filter, required skills filter, budget range filter, sorting, and pagination.
- Submit proposals with cover letter, proposed budget, and estimated delivery days.
- Duplicate proposal prevention enforced at both controller and MongoDB unique index levels.
- Track proposals (`Pending`, `Accepted`, `Rejected`), withdraw pending proposals, and view hired projects.

### Admin
- Dedicated admin login and platform statistics console (users, freelancers, clients, projects, proposals).
- Search and filter registered users; suspend, reactivate, or remove non-admin accounts.
- Search, filter, moderate status, or remove inappropriate projects (with cascade cleanup).

## 5. Technologies Used

- **Frontend:** React 18, React Router v6, Axios, HTML5, CSS3 (custom design tokens), Vite, Lucide Icons
- **Backend:** Node.js, Express.js, Mongoose, bcryptjs, jsonwebtoken, express-validator, Helmet, CORS, Morgan, express-rate-limit
- **Database:** MongoDB (with optional `mongodb-memory-server` fallback strictly for local dev/testing)

## 6. System Architecture

```mermaid
flowchart LR
  U[Browser: React + Vite SPA] -->|Axios + Bearer JWT| API[Express.js REST API]
  API --> MW[Middleware: Auth, Role Check, Validation, Error Handler]
  MW --> CTRL[Controllers: Auth, Users, Projects, Proposals, Reviews, Admin]
  CTRL --> ODM[Mongoose ODM Models]
  ODM --> DB[(MongoDB Database)]
```

## 7. Folder Structure

```text
SkillConnect/
├── backend/
│   ├── config/          # Environment loading & MongoDB connection
│   ├── controllers/     # Route business logic
│   ├── middleware/      # JWT auth, role authorization, validation, error handler
│   ├── models/          # Mongoose schemas (User, Project, Proposal, Review)
│   ├── routes/          # Express RESTful route modules
│   ├── utils/           # ApiError, asyncHandler, constants, JWT helper, seed & test scripts
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/         # Configured Axios client with JWT interceptors
│   │   ├── components/  # Reusable UI components (Navbar, Sidebar, Cards, Modals, etc.)
│   │   ├── context/     # AuthContext & ToastContext
│   │   ├── pages/       # All 16+ application pages
│   │   ├── styles/      # CSS variables & responsive stylesheets
│   │   ├── utils/       # Constants & formatters
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── docs/
│   ├── screenshots/     # Application screenshots
│   └── TESTING.md       # Test cases & verification report
├── .gitignore
├── CODE0_USAGE.md       # Documentation of 5 genuine Code0 AI planning sessions
├── package.json         # Convenience root scripts
├── README.md
└── vercel.json          # Vercel Services multi-service config (backend + frontend)
```

## 8. MongoDB Database Design

All relationships use Mongoose `ObjectId` references:

- **`users`**: `name`, `email` (unique), `password` (bcrypt hashed, `select: false`), `role` (`client` | `freelancer` | `admin`), `title`, `company`, `location`, `hourlyRate`, `skills[]`, `experience`, `bio`, `portfolio`, `isActive`, `createdAt`
- **`projects`**: `title`, `description`, `category`, `requiredSkills[]`, `budget`, `deadline`, `clientId` (ref `User`), `assignedFreelancerId` (ref `User`), `status`, `createdAt`
- **`proposals`**: `projectId` (ref `Project`), `freelancerId` (ref `User`), `coverLetter`, `proposedBudget`, `estimatedDays`, `status` (`Pending` | `Accepted` | `Rejected`), `createdAt` — **Unique index on `{ projectId, freelancerId }`**
- **`reviews`**: `projectId` (ref `Project`), `clientId` (ref `User`), `freelancerId` (ref `User`), `rating` (1–5), `feedback`, `createdAt` — **Unique index on `{ projectId, clientId }`**

## 9. API Endpoints

### Auth (`/api/auth`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a new client or freelancer |
| POST | `/api/auth/login` | Public | Log in and receive JWT |
| GET | `/api/auth/me` | Authenticated | Fetch current user profile |

### Users (`/api/users`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/users/freelancers` | Public | List/search active freelancers |
| GET | `/api/users/freelancers/:id` | Public | View public freelancer profile & reviews |
| GET | `/api/users/dashboard` | Authenticated | Role-specific dashboard KPIs & recent activity |
| PUT | `/api/users/profile` | Authenticated | Update profile details & skills |
| PUT | `/api/users/password` | Authenticated | Change account password |

### Projects (`/api/projects`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/projects` | Public | Search, filter, sort & paginate projects |
| GET | `/api/projects/mine` | Client | List client's posted projects |
| GET | `/api/projects/hired` | Client / Freelancer | List hired/assigned projects |
| GET | `/api/projects/:id` | Public (optionalAuth) | Get project details (+ caller's proposal state) |
| POST | `/api/projects` | Client | Create a new project |
| PUT | `/api/projects/:id` | Owner Client | Edit project details |
| PATCH | `/api/projects/:id/status` | Owner Client / Admin | Update project status |
| DELETE | `/api/projects/:id` | Owner Client / Admin | Delete project & cascade proposals/reviews |

### Proposals (`/api/proposals`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/proposals` | Freelancer | Submit proposal (duplicate-protected) |
| GET | `/api/proposals/my` | Freelancer | List submitted proposals |
| GET | `/api/proposals/received` | Client | List proposals received on client's projects |
| GET | `/api/proposals/project/:projectId` | Owner Client / Admin | List proposals for a single project |
| PATCH | `/api/proposals/:id/status` | Owner Client | Accept (auto-assigns project) or reject proposal |
| DELETE | `/api/proposals/:id` | Owner Freelancer | Withdraw a pending proposal |

### Reviews (`/api/reviews`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/reviews/freelancer/:freelancerId` | Public | List reviews received by a freelancer |
| POST | `/api/reviews` | Owner Client | Submit rating & feedback for completed project |

### Admin (`/api/admin`)
| Method | Endpoint | Access | Description |
|---|---|---|---|
| GET | `/api/admin/stats` | Admin | Platform-wide statistics & recent records |
| GET | `/api/admin/users` | Admin | Search & filter registered users |
| PATCH | `/api/admin/users/:id/status` | Admin | Suspend or reactivate user |
| DELETE | `/api/admin/users/:id` | Admin | Delete non-admin user & related records |
| GET | `/api/admin/projects` | Admin | List all projects for moderation |

## 10. Installation Instructions

```bash
git clone <your-repo-url>
cd SkillConnect
npm run install:all
```

## 11. Environment Variable Configuration

Copy the example env files (never commit real `.env` files to GitHub):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Key backend variables (`backend/.env`):

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/skillconnect
USE_MEMORY_DB=false
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

> **Tip:** If you do not have MongoDB installed locally when evaluating the app, set `USE_MEMORY_DB=true` in `backend/.env` to start a real temporary MongoDB engine via `mongodb-memory-server` with sample records automatically seeded on boot.

## 12. How to Run the Application

1. **Seed sample data** (when using your own local/Atlas MongoDB):
   ```bash
   npm run seed
   ```
   Seeded demo accounts created by `utils/seed.js`:
   - **Client:** `maya@northstarlabs.io` / `Password@123`
   - **Freelancer:** `arjun@devcraft.me` / `Password@123`
   - **Admin:** `admin@skillconnect.dev` / `Admin@123` (override via `SEED_ADMIN_PASSWORD`)

2. **Start the backend API** (port `5000`):
   ```bash
   npm run dev:backend
   ```

3. **Start the React frontend** (port `5173`):
   ```bash
   npm run dev:frontend
   ```

4. Open [http://localhost:5173](http://localhost:5173).

## 13. Screenshots

| Home Page | Browse Projects |
|---|---|
| ![Home Page](docs/screenshots/01-home.png) | ![Browse Projects](docs/screenshots/02-browse-projects.png) |

| Project Details | Client Dashboard |
|---|---|
| ![Project Details](docs/screenshots/03-project-details.png) | ![Client Dashboard](docs/screenshots/04-client-dashboard.png) |

| Received Proposals | Freelancer Dashboard |
|---|---|
| ![Received Proposals](docs/screenshots/05-received-proposals.png) | ![Freelancer Dashboard](docs/screenshots/06-freelancer-dashboard.png) |

| My Proposals | Freelancer Public Profile |
|---|---|
| ![My Proposals](docs/screenshots/07-my-proposals.png) | ![Freelancer Profile](docs/screenshots/08-freelancer-profile.png) |

| Admin Dashboard |
|---|
| ![Admin Dashboard](docs/screenshots/09-admin-dashboard.png) |

## 14. Testing Details

Run the automated end-to-end API verification suite against a running backend:

```bash
node backend/utils/apiTest.js
```

See [`docs/TESTING.md`](docs/TESTING.md) for the complete test matrix covering authentication, authorization, project CRUD, filtering, duplicate proposal prevention, proposal acceptance/rejection, reviews, and error handling.

## 15. Future Enhancements

- Real-time messaging between clients and freelancers using Socket.IO.
- File attachments for project briefs and proposal deliverables.
- Milestone-based escrow payments integration.
- Email notifications for proposal updates and deadlines.
- Saved/bookmarked projects for freelancers.
