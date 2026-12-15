# JobTrack – Job Application and Career Management System

## 1. Project Description
**JobTrack** is a web-based job application and career management platform developed using the MERN stack. It helps students, freshers, and experienced professionals manage their job search activities in one place.

Users can explore job opportunities, save jobs, apply for positions, track application progress, manage resumes, and organize interviews. The platform also provides an Admin module to manage job listings.

## 2. Features and Functionality

### Job Seeker Module

- **Dashboard:** View application statistics, upcoming interviews, saved jobs, and profile completion.
- **Find Jobs:** Browse and search available job opportunities.
- **My Applications:** Add, update, delete, and track job applications.
- **Saved Jobs:** Save interesting job opportunities for later.
- **Resume Manager:** Upload and manage resumes.
- **Interview Calendar:** Organize and track upcoming interviews.
- **Interview Preparation:** Access interview preparation resources.
- **Career Analytics:** View application progress and job search statistics.
- **My Profile:** Manage personal, educational, and professional information.
- **Settings:** Manage account preferences.

### Admin Module

- Create the first Admin account and sign in separately.
- Admin signup is available only until an Admin account exists; later signups are blocked.
- Admin dashboard with job and user statistics.
- Add new job listings.
- Edit and update existing job details.
- Delete job listings.
- Activate or deactivate job listings.
- View registered users.

### Application Status Tracking
Users can track their applications through different stages:

- Applied
- Under Review
- Shortlisted
- Assessment
- Interview Scheduled
- Selected
- Rejected
- Offer Received

## 3. Technologies Used

| Technology | Purpose |
|---|---|
| React.js | Frontend development |
| Node.js | Backend runtime |
| Express.js | Backend API development |
| MongoDB | Database |
| JavaScript | Application logic |
| HTML5 | Page structure |
| CSS3 | Styling |
| Git & GitHub | Version control |

## 4. Application Architecture
JobTrack follows a client-server architecture using the MERN stack.

```text
             JobTrack Application
                      |
          -------------------------
          |                       |
      Frontend                 Backend
       React.js              Node.js
                                  |
                              Express.js
                                  |
                            REST APIs
                                  |
                               MongoDB
```

**Frontend:** Handles user interfaces, dashboards, forms, job searches, and application management.

**Backend:** Handles authentication, authorization, business logic, and API requests.

**Database:** MongoDB stores user accounts, job listings, applications, saved jobs, and related information.

**User Roles:**

- Admin – Manages job listings and views registered users.
- Job Seeker – Searches, saves, and applies for jobs and manages personal application activities.

Job Seeker registration cannot assign the Admin role. Admin signup and sign-in use separate authentication flows, and Admin routes remain protected.

## 5. Setup and Installation

### Prerequisites
Install the following before running the project:

- Node.js
- npm
- MongoDB (local installation or MongoDB Atlas)
- Git

### Step 1: Clone the Repository

```bash
git clone https://github.com/deetchana07-04/Job-Tracker.git
```

### Step 2: Navigate to the Project

```bash
cd Job-Tracker
```

### Step 3: Install Dependencies
Install the backend and frontend dependencies in their respective folders.

```bash
cd server
npm install
```

```bash
cd ../client
npm install
```

> Update the folder names above if your actual project uses different names.

### Step 4: Configure Environment Variables
Create a `.env` file in the backend folder and configure your MongoDB connection and other required environment variables.

Example:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Do not upload your actual `.env` file or secret keys to GitHub.

### Step 5: Run the Application
Start the backend:

```bash
cd server
npm run dev
```

Start the frontend in another terminal:

```bash
cd client
npm run dev
```

Open the local frontend URL displayed in your terminal (commonly `http://localhost:5173` for Vite).

> Make sure the commands and folder names match your project's actual configuration.

### Admin Account Setup
Open `/admin/signup` to create the first Admin account, then sign in at `/admin/login`. The signup endpoint allows only one Admin account. No email delivery configuration is required.

### Development Test Login
The Job Seeker and Admin **Auto Login** buttons are enabled only in the Vite development server. Configure the test emails and passwords in `client/.env.local` using the keys in `client/.env.example`. The values are available to the development browser, so use disposable test accounts only and never production credentials. Restart the client dev server after changing the file.

## 6. Screenshots and Demonstration
Add screenshots of the following pages to a `screenshots` folder in your repository:

1. Login and Signup Page
2. Job Seeker Dashboard
3. Find Jobs Page
4. My Applications Page
5. Admin Dashboard
6. Job Management Page

Example:

```text
screenshots/
├── login.png
├── dashboard.png
├── find-jobs.png
├── applications.png
└── admin-dashboard.png
```

### Project Demonstration

- GitHub Repository: [https://github.com/deetchana07-04/Job-Tracker](https://github.com/deetchana07-04/Job-Tracker)
- Live Application: Add your deployed application URL here.
- Demo Video: Add your demonstration video link here.

## 7. AI Development Experience – Code0
During the development of JobTrack, AI assistance through Code0 was used to support the development process, understand implementation requirements, and improve the application.

The experience helped with breaking down requirements into smaller tasks, developing UI components, improving application workflows, and resolving development issues.

**Note:** Update this section to reflect the Code0 features and assistance you actually used.

## 8. Specific Tasks Where Code0 Was Used
Mention only the tasks you actually completed using Code0. Examples to verify:

1. **Login and Signup Interface:** Used AI assistance to plan and develop a simple, user-friendly authentication interface.
2. **Dashboard Development:** Used AI assistance to organize dashboard sections and display job application statistics.
3. **Admin Module:** Used AI assistance to plan admin pages and job listing management functionality.
4. **Job Management:** Used AI assistance to implement or refine adding, editing, updating, and deleting job listings.
5. **UI Improvements and Debugging:** Used AI assistance to identify issues, improve layouts, and troubleshoot development errors.

## 9. Future Enhancements

- AI-powered resume analysis.
- Smart job recommendations.
- AI-based job matching.
- Automated interview preparation.
- Email notifications for application updates.
- Skill gap analysis and learning recommendations.

## 10. Conclusion
JobTrack provides a centralized platform for managing the job search process. It brings job discovery, application tracking, resume management, and interview organization together in one application, making the job search process easier and more organized for students, freshers, and experienced professionals.
