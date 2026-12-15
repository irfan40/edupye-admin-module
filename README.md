# EduPye Admin

The administration app for EduPye: a React + TypeScript + Vite single-page app. It talks only to the EduPye backend (`edupye-backend`) and keeps no data of its own.

## Modules

| Path | Module | Backend API |
|---|---|---|
| `/dashboard` | Platform overview | `/api/admin/edupye-analytics` |
| `/academy/...` | EduPye Academy (tuition operations: students, admissions, programs, teachers, attendance, exams, fees, payroll, notices) | `/api/admin/tuition/*`, `/api/admin/academy/*` |
| `/users` | Admin and staff accounts | `/api/users/*` |
| `/cms` | Website content | `/api/admin/cms/*`, `/api/admin/landing-content` |

Sign-in pages: `/login` (staff), `/admin/login`, `/tuition-admin/login`, `/super-admin/login`.

Module access is enforced by the backend as well as hidden in the UI. Each account's `allowedModules` uses the module ids in `src/data/modulesData.ts`.

## Getting started

```bash
cp .env.example .env        # set VITE_API_URL to the backend
npm ci
npm run dev                 # http://localhost:5174
npm run build               # type-check + production build
```

To create the first Super Admin, run `npm run admin:create-super-admin` in `edupye-backend`; see that script for usage. No account or password is built into this app.

## Structure

- `src/services/apiClient.ts`: the single HTTP client. It sends the session token and returns to the sign-in page when the server ends the session (401).
- `src/services/*.service.ts`: API calls per area. Errors are passed to the screen, never replaced with sample data.
- `src/components/`: screens by area (`academy`, `pages/userManagement`, `cms`, `erp`, `auth`, `layout`, `tuition`).
