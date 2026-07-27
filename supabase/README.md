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

## Hourly 2D snapshots

The Home page reads hourly snapshots from `hourly_results`. Deploy the capture function:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase secrets set HOURLY_CAPTURE_SECRET=YOUR_LONG_RANDOM_SECRET
npx supabase functions deploy capture-hourly-2d --no-verify-jwt
```

In **Supabase Dashboard > Integrations > Cron**, create an HTTP job:

- Schedule: `30 2-14 * * *`
- Method: `POST`
- URL: `https://YOUR_PROJECT_REF.supabase.co/functions/v1/capture-hourly-2d`
- Header: `x-cron-secret: YOUR_LONG_RANDOM_SECRET`
- Body: `{}`

The UTC schedule runs at the start of every Myanmar hour from 9 AM through 9 PM. The function skips captures when the upstream API has no current-day number.
