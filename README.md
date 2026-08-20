# TeacherFlow

Smart Teacher Management System built with **Next.js + TypeScript + Tailwind + Prisma + PostgreSQL** and ready for Vercel deployment.

## Core Phase-1 Modules

- Authentication + RBAC (System Admin / Principal / Assistant / Teacher)
- Dashboard + Daily Control Center
- User Management
- Teachers + Teacher Profile
- Timetables
- Attendance & Absences
- Smart Substitution Suggestions
- Duties
- Leave Requests + Approval Flow
- Notifications
- Reports
- Fairness Analytics
- Activity Log
- Settings
- Global Search

## Stack

- Next.js App Router
- Prisma ORM
- PostgreSQL (Supabase / Neon compatible)
- Tailwind CSS

## Environment

Create `.env`:

```env
DATABASE_URL="******HOST:PORT/DB?schema=public"
AUTH_SECRET="change-this-secret"
SEED_ADMIN_PASSWORD="TeacherFlow2026!"
```

## Run locally

```bash
npm install
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
npm run dev
```

## Demo account (development only)

- Username: `admin`
- Password: `SEED_ADMIN_PASSWORD` (defaults to `TeacherFlow2026!` if not provided)

> Change the admin password immediately in production.
