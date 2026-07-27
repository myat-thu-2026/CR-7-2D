# MM 2D3D Supabase MVP

A browser-first live lottery app with Supabase-managed branding and contact content.

## Architecture

```text
2D API ──live results──────┐
Public visitor ────────────┼── React app
Admin ──site settings──────┘      ├── Supabase Postgres
                                 └── Supabase Storage
```

Lottery numbers are read-only and come from the live 2D API. Supabase stores site settings, contact information, images, and optional historical data.

## MVP features

- Public 2D and 3D result history
- Public calendar and holiday list
- Email/password admin authentication
- Live 2D API polling every 10 seconds
- Editable site names, announcements, colors, and images
- Editable phone, email, Telegram, Facebook, and Viber contacts
- Lottery result tables are read-only to browser users and administrators

## Setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in **SQL Editor**.
3. In **Authentication > Providers > Email**, enable email/password authentication. For the simplest local setup, disable email confirmation.
4. Copy the environment template and add the project URL and anon/publishable key:

   ```bash
   cp .env.example .env
   ```

5. Install and start the app:

   ```bash
   npm install
   npm run dev
   ```

Open the public app at `http://localhost:5173` and the CRUD dashboard at `http://localhost:5173/admin`.
The dashboard securely lets the first registered account claim admin access. After that first claim, later authenticated accounts cannot read or modify admin data.

## Security model

- The anon key is intentionally safe to ship in the browser.
- Never add a Supabase service-role key to `VITE_*` variables.
- Public users can only select rows.
- Only users listed in `admin_users` can modify data. The first-admin claim is serialized in the database and can only succeed while that table is empty.

## Verification

```bash
npm run typecheck
npm run build
```
