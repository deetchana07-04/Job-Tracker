# JobTrack – Job Search and Application Management (MERN)

JobTrack helps job seekers find opportunities, track applications, prepare for
interviews, and manage profile and resume information from one account.

## Features
- Create an account and securely sign in
- Personalized dashboard with application counts, activity, reminders, profile completion, and recommendations
- Search/filter admin-managed MongoDB job listings; check skill matches and stated eligibility requirements
- Save listings and create a linked application record when applying
- Private application CRUD with status history and follow-up dates
- Manage PDF resume versions and select a preferred resume
- Schedule interviews, set reminder times, and record outcomes
- Practice and save questions from the included interview question bank
- Review application and interview analytics
- Edit career-stage profile details, password, and notification preferences
- Separate role-protected Admin Dashboard for users, listings, companies, categories, applications, and analytics
- Server-side validation and user-scoped data access
- API tests with Jest + Supertest + in-memory MongoDB

## Tech Stack
MongoDB + Mongoose · Express.js · React 18 (Vite) · Node.js · Jest/Supertest

## Architecture
```
jobtrack/
├── server/
│   ├── src/
│   │   ├── config/db.js            # Mongo connection
│   │   ├── models/Job.js           # Schema + validation
│   │   ├── controllers/            # Business logic
│   │   ├── routes/                 # Express routers
│   │   ├── middleware/             # asyncHandler, id validation, error handler
│   │   ├── app.js                  # Express app (testable)
│   │   └── server.js               # Entry point
│   └── tests/jobs.test.js
└── client/
    └── src/
        ├── api.js                  # fetch wrapper
        ├── App.jsx                 # authenticated layout and page navigation
        ├── components/             # Job Seeker Dashboard and feature pages
        └── admin/                  # separate administrator login and dashboard
```
React (Vite, :5173) → proxy `/api` → Express (:5000) → MongoDB

### REST API
All endpoints below require the HttpOnly authentication cookie except register,
login, and logout. `/api/admin/*` and admin listing mutations additionally
require an active account with the administrator role.

| Endpoint | Description |
|---|---|
| `/api/auth/*` | Register, login, logout, and current user |
| `/api/jobs` | User-owned applications and status history |
| `/api/listings` | Search listings; admins can create, edit, deactivate, and list all |
| `/api/saved-jobs` | Save listings and move them into applications |
| `/api/dashboard` | Dashboard overview; `/analytics` returns career metrics |
| `/api/profile` | Profile, password, and notification preferences |
| `/api/resumes` | Upload, download, select, and delete PDF resumes |
| `/api/interviews` | User-owned interview schedules and outcomes |
| `/api/prep` | Question bank and user-saved questions |
| `/api/admin/*` | Admin-only platform dashboard, user, company, category, application, and analytics APIs |

## Setup
Prerequisites: Node 18+, MongoDB running locally (or a MongoDB Atlas URI).

```bash
# Backend
cd server
npm install
cp .env.example .env
# Set JWT_SECRET to a random value of at least 32 bytes.
# Generate one with: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npm run dev                 # http://localhost:5000

# Frontend (new terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

The example config uses local MongoDB. For MongoDB Atlas, replace `MONGO_URI` in
`server/.env` with your connection string. URL-encode special characters in the
credentials and allow your development IP address in Atlas network access
settings. Do not commit `server/.env`.

Authentication uses an HttpOnly cookie. Existing job records created before
accounts were added have no owner and are not exposed to signed-in users.

### Admin access and management

Create the first administrator at `/admin/signup`, then sign in at
`/admin/login`. Admin signup is available only until an admin account exists;
the application supports one admin account. Admin account creation and sign-in
do not require email delivery.

The optional `npm run promote-admin -- user@example.com` script can bootstrap
the single admin from an existing JobTrack account instead. A normal JobTrack
registration cannot assign itself the Admin role. Admin sign-in uses a
separate endpoint and rejects job-seeker accounts. Administrators can manage
users, companies, categories, and job listings. Removing a listing retains
application history, and admins can review application statuses and timeline
events but cannot change a job seeker's status. User detail views only include
limited education, skills, resume metadata, and application counts; resume
files and private application notes are not exposed.

Admins can also access the existing listing manager through the dashboard. Only
active, non-expired listings are available to job seekers. Applying creates a
private application record; users still follow the listing's external link to
submit their actual application.

### Data and notifications

Resume PDFs are stored privately under `server/uploads/resumes` and are excluded
from version control. Back up this directory along with the MongoDB database if
you need to retain uploaded files. The included question bank is bundled
curated content; question saves and all profile/application/interview data are
stored per user in MongoDB. Follow-up and interview reminder times are shown in
the app; outbound email delivery is not configured.

## Run tests
```bash
cd server && npm test
```

### Development test sign-in buttons

The one-click sign-in buttons are enabled only by the Vite development server.
The local `client/.env.local` file configures the test account emails and
passwords. These values are exposed to the development browser, so use
disposable test accounts only and never production credentials. Restart the
client dev server after changing the file.

## Screenshots
_Add screenshots / GIF here (dashboard, add form, filtered view)._

## Known Limitations
- Job listings are capped at 100 results; pagination is not implemented
- Resume storage is local to the server and should be replaced with private object storage for a multi-instance deployment
- Email notification delivery and automated background reminders are not configured
- No frontend automated tests

## AI Development Experience – Code0
> Fill this section in with what you ACTUALLY did. Keep it honest and specific.

### 1. <Task, e.g. Understanding / scaffolding the project structure>
- **Prompt / what I asked Code0:**
- **How it helped:**
- **What I verified myself:**
- **Outcome:**

### 2. <Task, e.g. Creating the Express CRUD API + Mongoose schema>
(same four points)

### 3. <Task, e.g. Debugging an error / validation bug>
(same four points)

### 4. <Task, e.g. Writing Jest/Supertest tests>
(same four points)

### 5. <Task, e.g. Refactoring or UI improvements>
(same four points)
