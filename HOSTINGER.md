# Deploying Superlite Asset Management to Hostinger

This Next.js application is configured to deploy cleanly to Hostinger using either **Hostinger Node.js Web Apps** (recommended) or **Hostinger Shared Hosting (Static Export)**.

## Option 1: Hostinger Node.js Web App Hosting (Recommended)

1. Push this repository to GitHub/GitLab or zip the project (excluding `node_modules` and `.next`).
2. In **hPanel -> Websites -> Add Website -> Node.js Web App**:
   - **Framework**: Next.js
   - **Node version**: 20 LTS or 22 LTS (or higher)
   - **Install command**: `npm install`
   - **Build command**: `npm run build`
   - **Start command**: `npm run start`
3. Deploy and visit your domain — the app opens directly on the Admin Login page (`/`).

## Option 2: Hostinger Shared / Business Hosting (Static HTML Export)

1. Open `next.config.mjs` and add `output: "export"` inside `nextConfig`.
2. Run:
   ```bash
   npm run build
   ```
3. Next.js generates a static `out/` folder (`images.unoptimized` is already enabled in `next.config.ts`).
4. Upload the contents of `out/` into Hostinger's `public_html` directory via File Manager or FTP.
