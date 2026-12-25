# Lead Management System

A full-stack, responsive **Lead Management System** built with **React.js**, **CodeIgniter 4 (REST API)**, and **MySQL**.

---

## Features

- **JWT Authentication & Role-Based Access Control (RBAC)**
  - Two roles: **Admin** and **User**
  - Strict backend enforcement on every API endpoint (ownership checks on view, edit, delete, and follow-up updates; Admin-only guards on import, export, user management, and status management)
  - Deactivated accounts are blocked immediately on API requests
- **Dashboard**
  - Total leads visible to the logged-in user (all for Admin, own only for User)
  - Status-wise lead counts with quick-filter links
  - Upcoming follow-ups list
  - Recently added / updated leads table
- **Lead Management**
  - Create, view, edit, and delete leads with client-side & server-side validation
  - Consistent country code format (e.g. `+91`) and phone stored as `VARCHAR` text
  - Duplicate prevention on `(country_code, phone)` enforced in both application validation and MySQL `UNIQUE` index
  - Search by name or phone number, filter by status (combined filters supported), reset filters, and server-side pagination with metadata
- **Follow-up / Activity History**
  - Log updates with status, message, and optional next interaction date
  - Automatically records logged-in user and timestamp
  - Immutable (append-only) history — no edit or delete endpoints exist
- **CSV Import & Export (Admin Only)**
  - Upload CSV with validation for required columns (`name, country_code, phone, status`), valid values, and duplicates (both against DB and within the file)
  - Displays summary counts and row-level error details
  - Export respects currently applied search & status filters
  - Includes [`sample_import.csv`](./sample_import.csv) for quick testing
- **User Management (Admin Only)**
  - List users, create new users, edit details/roles/passwords, and activate/deactivate accounts
  - Self-deactivation and self-demotion safeguards
- **Lead Status Management (Admin Only — Optional Feature Included)**
  - Add, edit, activate, or deactivate statuses
  - Prevents deleting statuses assigned to existing leads or history (recommends deactivation)

---

## Project Structure

```
lead mangement/
├── backend/                    # CodeIgniter 4 REST API
│   ├── app/Config/             # Cors, Filters, Routes
│   ├── app/Controllers/Api/    # Auth, Dashboard, Lead, Status, User controllers
│   ├── app/Filters/            # AuthFilter (JWT + active check), AdminFilter
│   ├── app/Libraries/          # JwtHelper, AuthContext, LeadNormalizer
│   ├── app/Models/             # User, Lead, LeadStatus, LeadUpdate models
│   ├── .env                    # Local environment configuration
│   └── .env.example            # Example environment configuration
├── frontend/                   # React.js (Vite) + Bootstrap 5 + Axios + React Router
│   ├── src/api/                # Axios instance with Bearer token interceptor
│   ├── src/components/         # Reusable UI components (forms, tables, filters, modals)
│   ├── src/context/            # AuthContext
│   ├── src/pages/              # Login, Dashboard, Leads, LeadForm, LeadDetails, Users, Statuses
│   ├── src/utils/              # Formatting & download helpers
│   ├── .env                    # Frontend API URL config
│   └── .env.example            # Example frontend env config
├── database/
│   └── lead_management.sql     # Full MySQL schema + sample seed data
├── sample_import.csv           # Sample CSV for testing valid & invalid import rows
└── README.md
```

---

## Prerequisites

- **PHP 8.1+** (with extensions: `intl`, `mbstring`, `mysqli`, `curl`, `fileinfo`, `json`)
- **Composer**
- **Node.js 18+** and **npm**
- **MySQL 5.7+ / MariaDB 10.4+** (e.g., via XAMPP)

---

## Sample Login Credentials (Local Testing Only)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@example.com` | `Admin@123` |
| **User** | `rahul@example.com` | `User@123` |
| **User** | `priya@example.com` | `User@123` |

> Do not use these sample credentials in production. Update `jwt.secret` in `backend/.env` before deploying.

---

## Setup & Installation

### Quick Start (Windows — One Click)

Double-click **[`start.bat`](./start.bat)** in the project root. It automatically:
1. Starts XAMPP MySQL (if not already running)
2. Imports `database/lead_management.sql` on first run (if database doesn't exist yet)
3. Starts the CodeIgniter 4 backend on `http://localhost:8081`
4. Starts the React frontend on `http://localhost:5173` and opens it in your browser

Double-click **[`stop.bat`](./stop.bat)** to stop all running services.

---

### Manual Setup

### 1. Database Setup (MySQL)

Start MySQL (e.g. from XAMPP Control Panel), then import `database/lead_management.sql`:

```powershell
# Using XAMPP MySQL CLI:
C:\xampp\mysql\bin\mysql.exe -u root < "database\lead_management.sql"
```

Or import `database/lead_management.sql` using **phpMyAdmin**.

This creates the `lead_management` database with tables:
- `users`
- `lead_statuses`
- `leads` (with `phone` as `VARCHAR(30)` and `UNIQUE (country_code, phone)`)
- `lead_updates` (append-only follow-up history)

### 2. Backend Setup (CodeIgniter 4)

```powershell
cd backend

# Install PHP dependencies (already installed if using this workspace)
composer install

# Copy env template if .env doesn't exist
copy .env.example .env
```

Verify database settings in `backend/.env`:
```ini
app.baseURL = 'http://localhost:8081/'

database.default.hostname = localhost
database.default.database = lead_management
database.default.username = root
database.default.password =
database.default.DBDriver = MySQLi
database.default.port = 3306

jwt.secret = 'your-strong-random-secret'
jwt.ttl = 86400
```

Start the backend server:
```powershell
php spark serve --port 8081
```
API base URL: `http://localhost:8081/api`

### 3. Frontend Setup (React + Vite)

Open a new terminal:

```powershell
cd frontend

# Install Node dependencies (already installed if using this workspace)
npm install

# Copy env template if .env doesn't exist
copy .env.example .env
```

Verify `frontend/.env`:
```ini
VITE_API_BASE_URL=http://localhost:8081/api
```

Start the React dev server:
```powershell
npm run dev
```
Open the URL printed in the terminal (default: `http://localhost:5173`).

---

## REST API Reference

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Public | Authenticate user and receive JWT |
| `GET` | `/api/auth/me` | Auth | Get logged-in user profile |
| `POST` | `/api/auth/logout` | Auth | Logout current user |
| `GET` | `/api/dashboard` | Auth | Role-scoped totals, status counts, upcoming follow-ups, recent leads |
| `GET` | `/api/leads` | Auth | Paginated, searchable, filterable leads (`search`, `status_id`, `page`, `per_page`) |
| `POST` | `/api/leads` | Auth | Create a new lead |
| `GET` | `/api/leads/{id}` | Auth + Owner/Admin | Lead details + immutable follow-up history |
| `PUT` | `/api/leads/{id}` | Auth + Owner/Admin | Update lead details |
| `DELETE` | `/api/leads/{id}` | Auth + Owner/Admin | Delete lead (cascades history) |
| `POST` | `/api/leads/{id}/updates` | Auth + Owner/Admin | Add immutable follow-up update |
| `POST` | `/api/leads/import` | Admin | Bulk import leads from CSV with row-level error report |
| `GET` | `/api/leads/export` | Admin | Export filtered leads to CSV |
| `GET` | `/api/statuses` | Auth (`?all=1` Admin) | List active statuses (or all for Admin) |
| `POST` | `/api/statuses` | Admin | Create status |
| `PUT` | `/api/statuses/{id}` | Admin | Edit status |
| `PATCH` | `/api/statuses/{id}/toggle` | Admin | Activate / deactivate status |
| `DELETE` | `/api/statuses/{id}` | Admin | Delete unused status |
| `GET` | `/api/users` | Admin | List all users |
| `POST` | `/api/users` | Admin | Create user |
| `PUT` | `/api/users/{id}` | Admin | Update user details / role / password |
| `PATCH` | `/api/users/{id}/toggle` | Admin | Activate / deactivate user |

---

## Git Version Control

If Git is installed on your machine, initialize a repository from the project root:

```powershell
git init
git add .
git commit -m "Initial commit: Lead Management System (React + CI4 + MySQL)"
```
