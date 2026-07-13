# Nourish

A quiet, personal nutrition tracker. Log what you eat, watch calories and protein
(consumed and remaining), and keep the history forever. Built to deploy entirely
from the browser — no terminal needed at any step.

- **Stack:** Next.js (App Router) · TypeScript · Tailwind v4 · Supabase (auth + Postgres) · Vercel
- **Auth:** passwordless email magic link
- **Storage:** your data lives in your own Supabase database and syncs across every device you sign in on

---

## What's inside

| Page | What it does |
| ---- | ------------ |
| **Today** | Calories + protein eaten and remaining, animated bars, carbs & fat, add/edit/delete meals |
| **History** | Every past day, expandable, filter by date, copy any day's meals to today |
| **Foods** | Search the database, star favorites, add / edit / delete your own foods |
| **Trends** | Daily calories & protein vs. goal, averages, goal-hit counts |
| **Weight** | Log weight, trend line with a 7-day rolling average, weekly / monthly averages, total change |
| **Settings** | Calorie goal, protein goal, name, kg/lb units |

Bar colors follow your rules: protein turns green once the goal is reached; calories
stay green under target, go orange past 90%, and red when you're over.

---

## Deploy it (100% in the browser)

### 1 · Put the code on GitHub
1. Create a new repository at [github.com/new](https://github.com/new).
2. On the repo page choose **uploading an existing file** and drag in every file
   and folder from this project (skip `node_modules` — it isn't included and isn't needed).
3. Commit.

### 2 · Create the Supabase project
1. Go to [supabase.com](https://supabase.com) → **New project**. Pick a name and a
   database password (you won't need the password again for this app).
2. When it's ready, open **SQL Editor → New query**, paste the entire contents of
   `supabase/schema.sql`, and press **Run**. This creates every table, locks each
   user's data down with row-level security, and loads your food list.
3. Open **Project Settings → API** and copy two values:
   - **Project URL**
   - the **anon / public** key (newer projects may label it *publishable key* — use that one)

### 3 · Deploy on Vercel
1. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repo.
2. Before deploying, open **Environment Variables** and add:

   | Name | Value |
   | ---- | ----- |
   | `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | your anon / publishable key |

3. Click **Deploy**. Copy the live URL Vercel gives you (e.g. `https://nourish-xxxx.vercel.app`).

### 4 · Point Supabase auth at your site
Back in Supabase → **Authentication → URL Configuration**:
- Set **Site URL** to your Vercel URL.
- Under **Redirect URLs**, add `https://your-vercel-url/**`.

Email provider is on by default, so magic links work immediately.

### 5 · Sign in
Open your Vercel URL, enter your email, click the link Supabase emails you, and start
logging. Your goals default to **1350 kcal** and **75 g protein** and are editable in Settings.

---

## Notes
- **First user setup is automatic:** a profile row is created the first time you sign in.
- **History is permanent** unless you delete an entry yourself.
- **Shared vs. custom foods:** the seeded foods are read-only and shared; anything you
  add in the Foods tab is private to you and fully editable.
- **Supabase free tier** covers a personal tracker comfortably. Its built-in email has a
  low hourly send limit, which is plenty for signing yourself in.

## Run locally (optional, needs Node 18+)
```
npm install
# create .env.local with the two NEXT_PUBLIC_ variables above
npm run dev
```
