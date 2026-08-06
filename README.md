# MM 2D3D Supabase MVP

A browser-first hourly lottery app managed through a secure Supabase admin dashboard.

## Architecture

```text
Admin ──winning schedule + site settings── Supabase
                                              ↓
Public visitor ───────────────────────── React app
```

Administrators schedule six winning numbers at two-hour intervals from 10 AM through 8 PM Myanmar time. Row Level Security keeps future winners private until their release hour.

## MVP features

- Public hourly 2D history and calendar
- Email/password admin authentication
- Admin-managed hourly winning-number schedule
- Automatic time-based release without an external 2D API
- Editable site names, announcements, colors, and images
- Editable phone, email, Telegram, Facebook, and Viber contacts
- Future winning numbers are hidden from public database queries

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
- Public users can only read hourly winners whose release time has passed.
- Only users listed in `admin_users` can modify data. The first-admin claim is serialized in the database and can only succeed while that table is empty.

## Verification

```bash
npm run typecheck
npm run build
```
