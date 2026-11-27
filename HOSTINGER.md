# Deploying Superlite Assets Tracking to Hostinger (with MySQL)

This Next.js application is configured to deploy to **Hostinger Node.js Web Apps** backed by **Hostinger MySQL**.

## 1. Hostinger MySQL Setup

1. Create a MySQL database and user in **Hostinger hPanel -> Databases -> Management**.
2. **(Optional)** You can import `db/schema.sql` in **phpMyAdmin**, or skip this step—the app automatically creates all tables and seeds the initial Admin account (`admin@superlite.io` / `Admin@2026`), Roles, and Master Data on first request.

## 2. Hostinger Environment Variables

In **hPanel -> Websites -> Node.js Web App -> Environment Variables**, add:

- Either `DATABASE_URL`:
  `mysql://DB_USER:DB_PASSWORD@DB_HOST:3306/DB_NAME`
- **Or** separate variables (helpful if your password contains special characters):
  - `DB_HOST` (e.g. `localhost` or the MySQL host shown in hPanel)
  - `DB_PORT` (`3306`)
  - `DB_USER`
  - `DB_PASSWORD`
  - `DB_NAME`
- `AUTH_SECRET` = a long random secret string (32+ characters)

## 3. Build & Run Settings on Hostinger

- **Framework:** Next.js
- **Node.js version:** 22 LTS
- **Install command:** `npm install`
- **Build command:** `npm run build` *(uses `next build --webpack`)*
- **Start command:** `npm run start`

## 4. Verify Connection

After deploying, visit `/api/health` on your domain to confirm `{ "ok": true, "configured": true, "db": "mysql" }`.
