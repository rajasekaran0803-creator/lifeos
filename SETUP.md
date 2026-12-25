# Setting up sync (about 10 minutes, free)

Without this the app still works fully, on one device. Do this to use the same data on your phone and laptop.

1. Create a free project at https://supabase.com (any region near you).
2. Open **SQL editor**, paste the contents of `supabase/schema.sql`, and run it. This creates one table with row-level security, so each account only sees its own data.
3. Open **Project settings → API** and copy the **Project URL** and the **anon public** key.
   Use only the anon key. Never put the `service_role` key in this app.
4. Copy `.env.example` to `.env.local` and paste both values.
5. (Optional, easiest for personal use) In **Authentication → Providers → Email**, turn off "Confirm email" so you can sign in right after creating the account.
6. Run `npm run build` and host the `dist` folder on any static host (Netlify, Vercel, Cloudflare Pages, GitHub Pages). Set the same two variables in the host's settings. The app must be served over HTTPS to install on a phone.
7. Open the app on both devices, go to **Settings → Account and sync**, and sign in with the same account. Existing local tasks upload on first sync.

How it behaves
- Edits are saved on the device first and sync within a couple of seconds, when you come back online, and every minute.
- If the same task is edited on two devices, the most recent edit wins.
- Deleted tasks are kept as hidden records so the delete reaches your other devices.
- Signing out keeps the data on that device.
