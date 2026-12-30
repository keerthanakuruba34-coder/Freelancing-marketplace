# SkillConnect — Testing Documentation

## 1. Automated REST API Verification (`backend/utils/apiTest.js`)

Executed against the live Express.js + Mongoose backend connected to a real MongoDB 7.0.24 instance (`mongodb-memory-server` in local dev verification mode).

**Result:** `30 / 30 PASSED`

| # | Category | Test Case | Expected Status | Actual Result |
|---|---|---|---|---|
| 1 | Health | `GET /api/health` | `200 OK` | PASS |
| 2 | Auth | Login with wrong password | `401 Unauthorized` | PASS |
| 3 | Auth | Register new Client account | `201 Created` + JWT | PASS |
| 4 | Auth | Register with duplicate email | `409 Conflict` | PASS |
| 5 | Auth | Register Freelancer 1 | `201 Created` | PASS |
| 6 | Auth | Register Freelancer 2 | `201 Created` | PASS |
| 7 | Security | Attempt public self-registration as `admin` | `400 Bad Request` | PASS |
| 8 | Security | Access `/api/users/dashboard` without Bearer token | `401 Unauthorized` | PASS |
| 9 | RBAC | Freelancer attempts `POST /api/projects` | `403 Forbidden` | PASS |
| 10 | RBAC | Freelancer attempts `GET /api/admin/stats` | `403 Forbidden` | PASS |
| 11 | RBAC | Client attempts `GET /api/admin/stats` | `403 Forbidden` | PASS |
| 12 | Projects | Client creates project | `201 Created` | PASS |
| 13 | Projects | Owner client updates project title & budget | `200 OK` | PASS |
| 14 | Search/Filter | Filter by keyword, category, min/max budget | `200 OK` (matches created project) | PASS |
| 15 | Search/Filter | Search non-existent keyword | `200 OK` (empty list) | PASS |
| 16 | Proposals | Freelancer 1 submits proposal | `201 Created` | PASS |
| 17 | Proposals | Freelancer 1 attempts duplicate proposal | `409 Conflict` | PASS |
| 18 | Proposals | Freelancer 2 submits proposal | `201 Created` | PASS |
| 19 | Proposals | Client accepts Freelancer 1's proposal | `200 OK`, project marked `Assigned` | PASS |
| 20 | Proposals | Competing pending proposal automatically rejected | Freelancer 2 status = `Rejected` | PASS |
| 21 | Lifecycle | Client marks project `Completed` | `200 OK` | PASS |
| 22 | Reviews | Client submits 5-star review for completed project | `201 Created` | PASS |
| 23 | Reviews | Client attempts duplicate review for same project | `409 Conflict` | PASS |
| 24 | Error Handling | Request invalid ObjectId (`GET /api/projects/not-a-valid-id`) | `400 Bad Request` | PASS |
| 25 | Admin | Admin login with seeded credentials | `200 OK` | PASS |
| 26 | Admin | Fetch platform statistics (`GET /api/admin/stats`) | `200 OK` (live DB counts) | PASS |
| 27 | Cleanup | Owner deletes project (cascades proposals & reviews) | `200 OK` | PASS |
| 28–30 | Admin | Admin deletes temporary test accounts | `200 OK` | PASS |

### How to Re-run Automated API Tests

With the backend running on `http://localhost:5000`:

```bash
node backend/utils/apiTest.js
```

## 2. Frontend Production Build Verification

Command executed:

```bash
npm --prefix frontend run build
```

Result: Vite v6.4.6 built cleanly in 2.60s with zero errors (`1677 modules transformed`).

## 3. Manual / Browser UI Checklist

- [x] Home page renders hero, live open projects, categories, featured projects, footer.
- [x] Browse Projects page filters by title, category, skills, budget range, and handles empty states.
- [x] Project Details page renders description, skills, budget, deadline, client card, and role-appropriate action buttons.
- [x] Client login redirects to `/client/dashboard` with KPI cards, posted projects table, and recent proposals.
- [x] Received Proposals page displays incoming pitches with freelancer ratings and Accept/Reject actions.
- [x] Freelancer login redirects to `/freelancer/dashboard` with KPI cards, recent proposals, and open projects.
- [x] My Proposals & Public Freelancer Profile pages render cleanly.
- [x] Admin login redirects to `/admin/dashboard` with platform stats, user management, and project moderation.
- [x] No uncaught console errors or failed API requests across tested flows.

Screenshots captured during verification are saved in [`docs/screenshots/`](screenshots/).

### Post-Verification Polish Applied
- Fixed singular/plural formatting for `1 proposal` ([ProjectCard.jsx](../frontend/src/components/ProjectCard.jsx)) and `1 review` ([ReceivedProposalsPage.jsx](../frontend/src/pages/ReceivedProposalsPage.jsx)).
- Removed nested `<main>` landmark inside dashboard pages ([DashboardLayout.jsx](../frontend/src/components/DashboardLayout.jsx)).
- Tuned `.stats-grid` column sizing (`minmax(168px, 1fr)`) so 5-card dashboards fit cleanly in one row on desktop viewports.
