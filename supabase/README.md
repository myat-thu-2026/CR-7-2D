# Supabase setup

1. Create a Supabase project.
2. Open **SQL Editor**, paste `schema.sql`, and run it.
3. Open **Authentication > Providers > Email** and enable email/password authentication. Disable email confirmation for the simplest local setup.
4. Copy the project URL and anon/publishable key into the root `.env`:

   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-or-publishable-key
   ```

The SQL migration creates the tables, public read policies, admin-only write policies, settings seed, first-admin bootstrap functions, and public `assets` storage bucket.

Open `/admin` and create the first administrator. The database permits exactly one initial claim; later accounts are denied unless an existing administrator is deliberately added to `admin_users`.

Do not put the service-role key in this Vite application.

## Hourly winning numbers

Use the **Winning** tab under `/admin` to schedule six two-digit winners at two-hour intervals from 10 AM through 8 PM Myanmar time. No cron job or external 2D API is required.

Future rows are visible to administrators but protected from public queries by Row Level Security. During the final five minutes before each slot (for example 8:25–8:29 PM for an 8:30 PM draw), public clients see only the tens digit from the stored winner while the ones digit keeps rolling through every other digit except the stored ones digit, so the full winner can never appear early on screen. The full two-digit number appears at the scheduled release time.
