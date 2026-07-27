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
