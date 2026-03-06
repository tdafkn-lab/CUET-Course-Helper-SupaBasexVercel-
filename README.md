<p align="center">
  <img src="public/cuet_logo.png" alt="CUET Logo" width="100" />
</p>

<h1 align="center">CUET Course Helper</h1>

<p align="center">
  <strong>A centralized academic hub for Chittagong University of Engineering & Technology students</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Frontend-Vanilla%20JS-F7DF1E?logo=javascript" />
  <img src="https://img.shields.io/badge/Backend-Supabase-3ECF8E?logo=supabase" />
  <img src="https://img.shields.io/badge/Hosting-Vercel-000000?logo=vercel" />
  <img src="https://img.shields.io/badge/Build-Vite-646CFF?logo=vite" />
</p>

---

## 🎯 Overview

CUET Course Helper is a full-featured student portal that streamlines academic life at CUET. It provides a single platform to access course materials synced from Google Drive, track class routines, manage assessments, use academic calculators, and engage with department communities — all accessible from any device with a modern, responsive dark-themed UI.

---

## ✨ Features

### 📚 Academic Resources
- **Google Drive Integration** — Browse, search, and preview course materials (PDFs, images, documents) synced directly from shared department Google Drive folders
- **Embedded Document Viewer** — Preview files inline with a built-in PDF/image viewer, complete with bookmarking and an "Open in New Tab" fallback
- **Bookmarks & Recently Viewed** — Track frequently accessed files across sessions with cloud-synced bookmarks

### 📊 Dashboard
- **Personalized Dashboard** — Displays today's classes, next upcoming class countdown, department chat, and bookmarked files
- **Class Routine Viewer** — View your batch-specific class schedule with current-class highlighting
- **To-Do List** — Quick sidebar-integrated task manager synced to Supabase

### 🧮 Academic Tools
- **GPA Calculator** — Compute semester GPA from course credits and grades
- **CGPA Calculator** — Track cumulative GPA across semesters
- **Scientific Calculator** — Full-featured calculator with trigonometric functions, logarithms, and expression evaluation powered by Math.js
- **Function Grapher** — Plot mathematical functions interactively
- **Exam Countdown** — Track days until upcoming assessments
- **Unit Converter** — Convert between common engineering units

### 👥 Community
- **Department Group Chat** — Real-time messaging within department and batch groups
- **Announcements** — Push notifications for new department announcements with unread indicators
- **Resource Requests** — Submit requests for missing resources, report issues, or upload materials
- **CR Directory** — View Class Representative contact information

### 🛡️ Admin Panel
- **User Management** — View and manage registered users with role-based access
- **Routine Management** — Upload and manage class routines via Excel import
- **Drive Mapping** — Configure Google Drive folder-to-semester mappings and trigger sync operations
- **Announcements** — Create, edit, and delete department announcements
- **CR Management** — Add and manage Class Representative contacts
- **Section Rules** — Configure batch-to-section assignment rules
- **Community Submissions** — Review student-submitted requests, reports, and uploads

### 🎮 Extras
- **Flappy CUET** — An embedded Flappy Bird minigame with a department leaderboard
- **Theme System** — Multiple dark themes (Navy, Purple, Monochrome)

---

## 🏗️ Technology Stack

| Layer | Technology |
|---|---|
| **Frontend** | Vanilla JavaScript (ES Modules), HTML5, CSS3 |
| **Build Tool** | Vite 5 |
| **Backend** | Supabase (PostgreSQL + PostgREST API) |
| **Authentication** | Supabase Auth (Email/Password, OTP, Google OAuth) |
| **Edge Functions** | Supabase Edge Functions (Deno) — Google Drive sync |
| **Hosting** | Vercel (Static SPA deployment) |
| **Analytics** | Google Analytics (gtag.js) |
| **Libraries** | Math.js (calculator engine), function-plot (graphing), pdfjs-dist |

---

## 🔐 Authentication System

CUET Course Helper uses **Supabase Auth** with three authentication methods:

1. **Email + Password** — Standard sign-in with `@student.cuet.ac.bd` emails only
2. **OTP (Magic Link)** — Passwordless login via a 6-digit code sent to the student's email
3. **Google OAuth** — One-click sign-in through Google, with automatic profile creation

All routes are protected by an auth guard that redirects unauthenticated users to the login page. Admin routes require an additional `role = 'admin'` check on the user profile. Sessions are managed via Supabase's built-in JWT token system with automatic refresh.

---

## 📂 Project Structure

```
├── index.html                  # SPA entry point
├── package.json                # Dependencies and scripts
├── vite.config.js              # Vite build configuration
├── vercel.json                 # Vercel SPA rewrite rules
├── .env.example                # Environment variable template
├── .gitignore                  # Git exclusion rules
│
├── public/                     # Static assets
│   ├── cuet_logo.png           # University logo
│   ├── cuet_map.jpg            # Campus map
│   └── logos/                  # Department logos (12 departments)
│
└── src/
    ├── main.js                 # App bootstrap, routing, layout assembly
    │
    ├── components/             # Reusable UI components
    │   ├── sidebar.js          # Navigation sidebar with semester accordions
    │   ├── topbar.js           # Top navigation bar with search
    │   ├── pdfviewer.js        # Embedded document viewer panel
    │   ├── widgets.js          # Dashboard widgets (routine, bookmarks, etc.)
    │   ├── groupChat.js        # Real-time department chat
    │   ├── flappy.js           # Flappy Bird minigame
    │   ├── skeleton.js         # Loading skeleton templates
    │   └── dashboardModals.js  # Dashboard modal dialogs
    │
    ├── pages/                  # Route-specific page renderers
    │   ├── login.js            # Authentication (Sign In / Register)
    │   ├── dashboard.js        # Main dashboard
    │   ├── materials.js        # File browser for Google Drive resources
    │   ├── admin.js            # Full admin panel (1200+ lines)
    │   ├── tools.js            # Academic tools hub
    │   ├── calculators.js      # GPA/CGPA/Scientific calculators
    │   ├── community.js        # Community features
    │   ├── assessments.js      # Assessment tracker
    │   ├── marks.js            # Marks/grade tracker
    │   ├── teachers.js         # Faculty directory
    │   ├── cr_directory.js     # CR contacts page
    │   ├── set_password.js     # Initial password setup
    │   ├── reset_password.js   # Password reset flow
    │   ├── forgot_password.js  # Forgot password flow
    │   └── restricted.js       # Access denied page
    │
    ├── utils/                  # Shared utilities
    │   ├── api.js              # All Supabase database queries (50+ functions)
    │   ├── auth.js             # Authentication logic (login, OTP, OAuth, session)
    │   ├── supabase.js         # Shared Supabase client singleton
    │   ├── router.js           # History API SPA router
    │   ├── storage.js          # Bookmarks, preferences, cloud sync
    │   └── ui.js               # Toast notification system
    │
    ├── styles/                 # CSS stylesheets
    │   ├── main.css            # Design tokens, variables, base styles
    │   ├── components.css      # Component-specific styles
    │   └── layout.css          # Layout grid, responsive breakpoints
    │
    └── data/
        └── courses.json        # Department/course metadata (all departments)
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- A Supabase project with the required schema
- Google OAuth credentials (for Google Sign-In)

### Installation

```bash
# Clone the repository
git clone https://github.com/tdafkn-lab/CUET-Course-Helper-SupaBasexVercel-.git
cd CUET-Course-Helper-SupaBasexVercel-

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env
# Edit .env with your Supabase URL, Anon Key, and Google Client ID

# Start development server
npm run dev
```

### Deployment

The application is deployed to **Vercel** as a static SPA. The `vercel.json` file routes all paths to `index.html` to support client-side routing.

```bash
# Build for production
npm run build

# Preview production build locally
npm run preview
```

Environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_GOOGLE_CLIENT_ID`) must be configured in the Vercel project settings.

---

## 📋 Environment Variables

| Variable | Description |
|---|---|
| `VITE_SUPABASE_URL` | Your Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous (public) API key |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth 2.0 Client ID |

---

## 📄 License

This project is private and maintained by the Tahomid Asif Khan
Mechanical Engineering'24
CUET
