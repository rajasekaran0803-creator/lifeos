# Deploy LifeOS to GitHub Pages (free)

1. Create a new repository on GitHub (for example `lifeos`). Public is simplest; Pages on private repos needs a paid plan.
2. From this project folder:
   ```
   git init
   git add .
   git commit -m "LifeOS"
   git branch -M main
   git remote add origin https://github.com/<your-username>/lifeos.git
   git push -u origin main
   ```
3. On GitHub open **Settings > Pages** and set **Source** to **GitHub Actions**.
4. The push already triggered **.github/workflows/deploy.yml**. Watch it under the **Actions** tab. When it is green, your app is at
   `https://<your-username>.github.io/lifeos/`
5. Optional, for sync across devices: after following SETUP.md, add two **Variables** (not secrets) under
   **Settings > Secrets and variables > Actions > Variables**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then re-run the workflow.
   The anon key is designed to be public; the data is protected by the row-level security rules in `supabase/schema.sql`. Never use the `service_role` key.
6. In Supabase **Authentication > URL Configuration**, set the Site URL to your GitHub Pages address.
7. Install on your phone: open the address in Chrome (Android) or Safari (iPhone), then **Add to Home Screen**.

Notes
- If the repository is named `<your-username>.github.io`, the site lives at the root: change `VITE_BASE` in the workflow to `/`.
- Using a custom domain: also set `VITE_BASE` to `/`.
- Every push to `main` redeploys. The app updates itself the next time it is opened.
- Data stays in each person's browser unless sync is configured. The site itself holds no user data.
