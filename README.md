# Quiz.Live

A live multiplayer quiz prototype — admins build quizzes, host live games, and see real-time leaderboards; players join from their phone using a room code, pick an avatar, and answer alongside everyone else.

This repo currently ships as a **front-end prototype** (HTML + Babel-in-browser JSX). The guide below walks you through turning it into a real, free-tier production app on **Vercel + Supabase**.

---

## What's in the box

| File | Purpose |
| --- | --- |
| `Quiz Live.html` | Entry HTML. Loads React + the Babel scripts. |
| `app.jsx` | Root router. Switches between Admin Console and Live Game demo. |
| `admin-home.jsx` | Admin console — quiz library, editor, launch flow. |
| `auth.jsx` | Sign in / Sign up gate + account menu + change-password modal. |
| `quiz-results.jsx` | Read-only post-game report (podium / per-question / players). |
| `screens.jsx` | Player phone screens (join, avatar, lobby, question, leaderboard). |
| `admin.jsx` | Admin desktop screens for the live game (lobby / question / leaderboard). |
| `data.jsx` | Static data — characters, fallback questions, bot names. |
| `schema.sql` | Postgres schema for Supabase. |
| `ARCHITECTURE.md` | Notes on data flow + suggested Next.js folder structure. |

> **State today** — users, sessions, and quiz libraries live in `localStorage`. Passwords are stored in plain text **on purpose** for the prototype. Replace this with Supabase Auth before going live.

---

## Run it locally (zero deps)

It's just static files — any static server works.

```bash
# Option A — Python
python3 -m http.server 5173

# Option B — Node (npx)
npx serve .

# then open http://localhost:5173/Quiz%20Live.html
```

**Demo account** (pre-seeded on first run):
- Name: `Rohit Agarwal`
- Password: `havells123`

This account ships with 5 sample quizzes covering every status — Draft, Scheduled, Live-ready, and Finished — so you can immediately try the editor, launch flow, and the post-game results report.

Brand new sign-ups land on an empty library with a "Create your first quiz" welcome state.

---

## Deploying to Vercel + Supabase (free tier)

This walks you all the way from "I have a zip" to "my friends can join my live quiz on their phones." Free tier limits are generous — Supabase gives 500 MB Postgres + 2 GB egress, Vercel gives 100 GB bandwidth — plenty for an internal tool.

### 1. Prerequisites

- A GitHub account (free)
- A Vercel account → [vercel.com/signup](https://vercel.com/signup) — sign in with GitHub
- A Supabase account → [supabase.com](https://supabase.com) — sign in with GitHub

### 2. Push the project to GitHub

```bash
unzip quiz-live.zip && cd quiz-live
git init
git add .
git commit -m "Initial import"
gh repo create quiz-live --public --source=. --push
# (or create the repo on github.com and `git push` manually)
```

### 3. Set up Supabase

1. Go to [app.supabase.com](https://app.supabase.com) → **New project**.
2. Name it `quiz-live`, pick a region close to your users, set a strong DB password, click **Create**.
3. Wait ~2 minutes for the database to provision.
4. In the left nav: **SQL Editor** → **New query** → paste the entire contents of `schema.sql` from this repo → **Run**.
   - This creates `users`, `quizzes`, `questions`, `game_sessions`, `players`, `answers`, plus a few helper functions and Row-Level-Security (RLS) policies.
5. Left nav: **Authentication → Providers** → ensure **Email** is enabled. Disable email confirmation under **Email Auth → "Confirm email"** if you want frictionless sign-up for an internal tool.
6. Left nav: **Project Settings → API** → copy two values into a scratchpad:
   - `Project URL` (looks like `https://xxxx.supabase.co`)
   - `anon public` API key

### 4. Wire up env vars

Create `.env.local` in the project root (Vercel reads this on import; locally you'd source it manually):

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOi...
```

For this static prototype, Vercel serves these variables via `api/runtime-config.js`.
No frontend bundling is required.

> The current prototype is pure static HTML so it doesn't read these yet. They become live once you migrate to the Next.js scaffold described in `ARCHITECTURE.md`. The vars are still safe to set early so Vercel has them ready.

### 5. Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new).
2. Import the `quiz-live` GitHub repo.
3. Framework preset: **Other** (for the static prototype) or **Next.js** (once you've migrated).
4. **Build Command** — leave blank for static; for Next.js: `next build`.
5. **Output Directory** — leave blank for static; for Next.js: `.next`.
6. **Environment variables** — paste the two `NEXT_PUBLIC_SUPABASE_*` values from step 3.6.
7. Click **Deploy**. ~60 seconds later you have a public URL like `quiz-live-abcd.vercel.app`.

Static entry is now `index.html` (auto-redirects to `Quiz Live.html`) so root URL works after deploy.

### 5.1 Supabase auth compatibility (current prototype behavior)

The prototype sign-in/sign-up now supports Supabase-backed storage with plaintext password fields to preserve current behavior exactly.

1. Run `schema.sql` in Supabase SQL editor.
2. Confirm table `app_users` exists.
3. Confirm seeded account exists:
   - Name: `Rohit Agarwal`
   - Password: `havells123`

If Supabase config is not present, auth falls back to existing localStorage behavior.

### 6. Connect a custom domain (optional)

In Vercel → Project → **Settings → Domains** → add your domain, follow the DNS instructions. Free SSL is auto-provisioned.

### 7. Going from prototype to production

The prototype mocks the realtime layer with `setTimeout`. To make it actually multiplayer:

1. Replace `localStorage` reads in `admin-home.jsx` with Supabase queries against the `quizzes` and `questions` tables.
2. Replace `auth.jsx` with `@supabase/auth-helpers-react` — `signUp`, `signInWithPassword`, `getSession`.
3. Use **Supabase Realtime** to broadcast game state. The pattern in `app.jsx`'s `LiveGame` component already follows a phase machine (`lobby → question → reveal → leaderboard → final`) — emit each phase change as a row insert into `game_sessions` and have players subscribe via `supabase.channel('room:<code>').on('postgres_changes', ...)`.
4. Score calculation already lives in one place (`POINTS_BASE + speedFactor * POINTS_SPEED_MAX` in `app.jsx`); move that into a Supabase Edge Function so clients can't cheat.

`ARCHITECTURE.md` has the full Next.js + Supabase folder map and event flow.

### 8. Supabase Auth gotchas

- The current `auth.jsx` stores passwords in plain text in `localStorage` for prototype speed. **Do not ship that.** Supabase Auth handles bcrypt + sessions for you.
- For an internal corporate tool you can lock sign-ups with the **"Allow new users to sign up"** toggle in Authentication → Settings, or restrict to a specific email domain via a database trigger.

---

## Free-tier ceilings (April 2026)

| Service | Free tier | Notes |
| --- | --- | --- |
| Vercel Hobby | 100 GB bandwidth/mo, unlimited static | Plenty for internal tools. |
| Supabase Free | 500 MB DB, 2 GB egress, 50K monthly auth users | Realtime subscriptions are unmetered. |
| GitHub Free | Unlimited public repos | — |

If you outgrow free, Supabase Pro is ~$25/mo and Vercel Pro is ~$20/mo. Until you have hundreds of concurrent players you won't need either.

---

## Troubleshooting

- **"Loading…" never goes away locally** — open the browser console. Babel parse errors in any `.jsx` file will halt the whole app.
- **Sign-in fails after deploy** — Supabase URL or anon key is wrong, or RLS is blocking. Check **Logs → Auth** in the Supabase dashboard.
- **Players see different leaderboard order** — clock skew between clients. Always sort on the server (Supabase function) before broadcasting.
- **Quiz appears in someone else's library** — you've rolled back to a global `localStorage` key. The current code uses `quizlive.library.v3:<username>` to scope per user.

---

## License

MIT for the prototype code. Replace before shipping internally.
