# Quiz.Live — Architecture & Deployment Handoff

Production-ready blueprint for a realtime multiplayer quiz platform. Pairs with `schema.sql` and the prototype in `Quiz Live.html`.

---

## Stack

| Layer | Choice | Free-tier note |
|---|---|---|
| Frontend | Next.js 15 (App Router) + TypeScript + Tailwind | Vercel Hobby is fine for ≤100 concurrent |
| State / animation | Zustand + Framer Motion | — |
| Backend | Supabase: Postgres + Realtime + Auth | Free tier: 500 MB DB, 2 GB egress, 200 concurrent realtime — fits 100 players easily |
| QR codes | `qrcode` (npm) — render server-side as data URL | — |

**Key constraint (free tier):** Supabase Realtime free tier caps at ~200 concurrent connections and 2M messages/month. Each player opens **one** channel and subscribes to it; that's the discipline below.

---

## Folder structure

```
app/
  (player)/
    page.tsx                 # /  — landing: room code + "Join"
    join/[roomCode]/page.tsx # entry from QR scan
    play/[gameId]/page.tsx   # avatar select → lobby → questions → leaderboard
  (admin)/
    admin/page.tsx           # admin login + create-room
    admin/[gameId]/page.tsx  # admin dashboard (lobby + game controls)
  api/
    games/route.ts           # POST: create game
    games/[id]/start/route.ts
    games/[id]/next/route.ts
    games/[id]/end/route.ts
    questions/route.ts       # CRUD for question bank

components/
  player/JoinForm.tsx
  player/AvatarGrid.tsx
  player/Lobby.tsx
  player/QuestionCard.tsx
  player/Leaderboard.tsx
  admin/RoomQR.tsx
  admin/PlayerList.tsx
  admin/AnswerDistribution.tsx
  admin/ReactionStream.tsx
  ui/                        # primitives: Button, Card, Input

hooks/
  useGame.ts                 # subscribes to games:UPDATE
  usePlayers.ts              # subscribes to players:INSERT/UPDATE
  useAnswers.ts              # subscribes to answers:INSERT (current question only)
  useReactions.ts            # subscribes to reactions:INSERT
  useCountdown.ts            # client-side timer keyed off question_started_at

lib/
  supabase/client.ts         # browser client
  supabase/server.ts         # server-component / route-handler client
  supabase/admin.ts          # service-role client (server-only!)
  scoring.ts                 # mirrors RPC for optimistic UI
  types.ts                   # generated from `supabase gen types`

styles/globals.css
tailwind.config.ts
.env.local.example
```

---

## Realtime channel design (one channel per game)

Every connected client (admin + each player) joins exactly **one** Realtime channel keyed on the game id: `game:{gameId}`. Free-tier-friendly because total channels = number of active games, not players.

```ts
const ch = supabase.channel(`game:${gameId}`, { config: { presence: { key: playerId } } });
```

Subscriptions on that channel:

| Event source | Postgres filter | Used by | Animation trigger |
|---|---|---|---|
| `players` INSERT | `game_id=eq.{gameId}` | admin lobby + player lobby | new avatar drops in |
| `games` UPDATE | `id=eq.{gameId}` | everyone | status flip → start game; index change → next question |
| `answers` INSERT | filter via `question_id=eq.{currentQ}` | admin only | live tally bars grow |
| `reactions` INSERT | `game_id=eq.{gameId}` | admin + player lobby | floating emoji |
| `presence` | — | admin | "Priya disconnected" |

**No polling.** Period.

### Why this is fast

- Player clients **don't subscribe to answers** — answers only fan out to the admin. That keeps the per-player payload tiny.
- The countdown timer is **derived locally** from `question_started_at` (broadcast once on game UPDATE) — no per-second messages.
- Reactions are insert-only and pruned with a daily cron (`delete from reactions where created_at < now() - interval '1 day'`).

---

## State machine (games.status)

```
waiting ──[admin: start]──▶ live ──[admin: next/timeout]──▶ live (next q)
                              │
                              └──[admin: end / last q]──▶ finished
```

Every transition is a single `update games set ...` — Realtime delivers it to all clients in one payload.

---

## Scoring — server authoritative

Clients never compute points. They call the `submit_answer(player_id, question_id, option)` RPC (defined in `schema.sql`). It:

1. Validates the game is `live` and the question is the current one.
2. Reads `question_started_at` server-side and computes `elapsed`.
3. Rejects late submissions (server clock = source of truth).
4. Awards `100 + round(100 × speedFactor)` for correct answers, 0 otherwise.
5. The `UNIQUE(player_id, question_id)` constraint guarantees no duplicate submissions even under concurrent retry.

Result: cheating via clock-skew, replay, or racing is impossible.

---

## Auth model

- **Admin**: real Supabase Auth (email/OTP). `host_id = auth.uid()`. RLS limits writes to their own games.
- **Player**: anonymous. On first join we issue a `client_token` (UUID stored in `localStorage`), so a refresh keeps the same player row. Player writes (reactions, answer-submission RPC) include the player_id, and RLS checks the row exists in a non-finished game.

---

## RLS summary (full SQL in `schema.sql`)

| Table | Read | Write |
|---|---|---|
| games | public | host only |
| players | public | open insert (constrained to active games), no direct update |
| questions | public | author only |
| game_questions | public | host only |
| answers | public | **no direct insert** — RPC only |
| reactions | public | inserter must own the player row |

---

## Deployment

### Supabase (one-time)

1. Create project at supabase.com (free tier).
2. SQL editor → run `schema.sql` end-to-end.
3. Auth → enable email magic-link.
4. Project settings → API → copy `Project URL` and `anon` key.
5. (Optional) Project settings → API → copy `service_role` key for admin SSR routes.

### Vercel

```bash
npx create-next-app@latest quiz-live --ts --tailwind --app
cd quiz-live && pnpm add @supabase/supabase-js @supabase/ssr framer-motion zustand qrcode
git init && git remote add origin <your-repo> && git push -u origin main
```

In the Vercel dashboard, import the repo and add env vars:

```
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...   # server-only, never NEXT_PUBLIC
```

Deploy. Vercel auto-builds on push.

### `.env.local.example`

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

---

## QR code

Server-render in the admin route to keep client bundle small:

```tsx
// app/(admin)/admin/[gameId]/page.tsx
import QRCode from 'qrcode';
const qrDataUrl = await QRCode.toDataURL(`${process.env.NEXT_PUBLIC_APP_URL}/join/${roomCode}`);
return <Image src={qrDataUrl} alt={`Join ${roomCode}`} width={240} height={240} />;
```

The path `/join/[roomCode]` is the player entry point — looks up the game by `room_code`, redirects to `/play/[gameId]`.

---

## Performance budget for 100 players

| Metric | Target | Strategy |
|---|---|---|
| Realtime msgs/player/min | < 30 | Players don't subscribe to `answers` |
| Initial JS bundle | < 200 KB gz | RSC + dynamic import the question screen |
| TTI on 4G | < 2.5 s | Avatars are inline SVG; no heavy assets |
| DB rows / 100-player game | ~700 | 100 players + 5 q × 100 answers + ~200 reactions |

---

## What's in the prototype vs. what this doc covers

| Area | Prototype | Production (this doc + schema.sql) |
|---|---|---|
| Visual + interaction design | ✅ | use as-is |
| State machine flow | ✅ simulated | wire to `games` table |
| Scoring math | ✅ client-side | move to `submit_answer` RPC |
| Bot players | ✅ | delete; real players replace |
| QR code | ✅ deterministic mock | swap for `qrcode` lib |
| Auth | ❌ | Supabase magic-link |
| Question editor | ❌ | `/admin/questions` CRUD |

The prototype's component tree (`screens.jsx`, `admin.jsx`) maps 1:1 to the `components/` folders above — port them to TSX file-by-file.

---

## Next steps for implementation

1. Scaffold Next.js + Supabase clients (`lib/supabase/*`).
2. Run `schema.sql`. Generate types: `supabase gen types typescript --project-id xxx > lib/types.ts`.
3. Port `screens.jsx` → `components/player/*.tsx` one screen at a time.
4. Wire `useGame` / `usePlayers` / `useAnswers` / `useReactions` hooks against the single `game:{id}` channel.
5. Replace simulated reducer in `app.jsx` with real RPC calls and channel events.
6. Ship. Monitor Supabase Realtime → Inspector during the first event.
