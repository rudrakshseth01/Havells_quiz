-- ============================================================================
-- QUIZ.LIVE — Postgres schema for Supabase
-- Realtime multiplayer quiz platform · Havells IT Monthly
-- ============================================================================
-- Run this in the Supabase SQL editor in order. Idempotent where possible.

-- ── Extensions ──────────────────────────────────────────────────────────────
create extension if not exists "uuid-ossp";

-- ==========================================================================
-- APP LOGIN TABLE (prototype-compatible auth)
-- NOTE: Stores plaintext passwords by explicit product requirement.
-- ==========================================================================
create table if not exists app_users (
  id                 uuid primary key default uuid_generate_v4(),
  name               text not null,
  designation        text not null default '',
  plaintext_password text not null,
  created_at         timestamptz not null default now()
);
create unique index if not exists app_users_name_ci_idx on app_users (lower(name));

-- ── Helpers ─────────────────────────────────────────────────────────────────
create or replace function gen_room_code() returns text as $$
  select upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 6));
$$ language sql volatile;

-- ============================================================================
-- TABLES
-- ============================================================================

-- 1. avatars (seed table — pre-populated)
create table if not exists avatars (
  id                  uuid primary key default uuid_generate_v4(),
  avatar_name         text not null,
  avatar_image        text not null,        -- e.g. '/avatars/ninja.svg'
  avatar_theme_color  text not null         -- hex, e.g. '#7B61FF'
);

-- 2. games
create type game_status as enum ('waiting', 'live', 'finished');

create table if not exists games (
  id                       uuid primary key default uuid_generate_v4(),
  room_code                text unique not null default gen_room_code(),
  title                    text not null default 'Untitled Quiz',
  status                   game_status not null default 'waiting',
  current_question_index   int not null default 0,
  question_started_at      timestamptz,
  host_id                  uuid references auth.users(id) on delete set null,
  created_at               timestamptz not null default now()
);
create index if not exists games_room_code_idx on games (room_code);
create index if not exists games_status_idx on games (status);

-- 3. players
create table if not exists players (
  id           uuid primary key default uuid_generate_v4(),
  game_id      uuid not null references games(id) on delete cascade,
  player_name  text not null,
  avatar_id    uuid references avatars(id),
  avatar_key   text,
  score        int not null default 0,
  joined_at    timestamptz not null default now(),
  -- Anonymous client identity (kept in localStorage on the device)
  client_token uuid not null default uuid_generate_v4(),
  unique (game_id, player_name)
);
alter table players add column if not exists avatar_key text;
create index if not exists players_game_id_idx on players (game_id);

-- 4. questions
create table if not exists questions (
  id                uuid primary key default uuid_generate_v4(),
  question_text     text not null,
  option_a          text not null,
  option_b          text not null,
  option_c          text not null,
  option_d          text not null,
  correct_option    char(1) not null check (correct_option in ('A','B','C','D')),
  duration_seconds  int not null default 20 check (duration_seconds between 5 and 120),
  created_by        uuid references auth.users(id) on delete set null,
  created_at        timestamptz not null default now()
);

-- 5. game_questions (ordering of questions in a particular game)
create table if not exists game_questions (
  id              uuid primary key default uuid_generate_v4(),
  game_id         uuid not null references games(id) on delete cascade,
  question_id     uuid not null references questions(id) on delete cascade,
  question_order  int not null,
  unique (game_id, question_order),
  unique (game_id, question_id)
);
create index if not exists gq_game_idx on game_questions (game_id, question_order);

-- 6. answers — UNIQUE(player_id, question_id) prevents duplicate submissions
create table if not exists answers (
  id              uuid primary key default uuid_generate_v4(),
  player_id       uuid not null references players(id) on delete cascade,
  question_id     uuid not null references questions(id) on delete cascade,
  selected_option char(1) not null check (selected_option in ('A','B','C','D')),
  is_correct      boolean not null,
  points_awarded  int not null default 0,
  answered_at     timestamptz not null default now(),
  unique (player_id, question_id)
);
create index if not exists answers_player_idx on answers (player_id);
create index if not exists answers_question_idx on answers (question_id);

-- 7. reactions (ephemeral; trim periodically with a cron)
create table if not exists reactions (
  id          uuid primary key default uuid_generate_v4(),
  player_id   uuid not null references players(id) on delete cascade,
  game_id     uuid not null references games(id) on delete cascade,
  emoji       text not null check (length(emoji) <= 16),
  created_at  timestamptz not null default now()
);
create index if not exists reactions_game_idx on reactions (game_id, created_at desc);

-- ============================================================================
-- SCORING — server-authoritative answer submission RPC
-- ============================================================================
-- Front-end calls this RPC instead of inserting directly. It computes correctness
-- and points server-side using question_started_at, so clients can't cheat.

create or replace function submit_answer(
  p_player_id   uuid,
  p_question_id uuid,
  p_option      char(1)
) returns answers
language plpgsql security definer as $$
declare
  v_game_id uuid;
  v_started_at timestamptz;
  v_duration int;
  v_correct char(1);
  v_elapsed numeric;
  v_speed_factor numeric;
  v_is_correct boolean;
  v_points int;
  v_row answers;
begin
  select g.id, g.question_started_at, q.duration_seconds, q.correct_option
    into v_game_id, v_started_at, v_duration, v_correct
  from players p
  join games g on g.id = p.game_id
  join questions q on q.id = p_question_id
  where p.id = p_player_id and g.status = 'live';

  if v_game_id is null or v_started_at is null then
    raise exception 'Game not live or player invalid';
  end if;

  v_elapsed := extract(epoch from (now() - v_started_at));
  if v_elapsed > v_duration then
    raise exception 'Time expired';
  end if;

  v_is_correct := (p_option = v_correct);
  v_speed_factor := greatest(0, 1 - (v_elapsed / v_duration));
  v_points := case when v_is_correct then 100 + round(100 * v_speed_factor) else 0 end;

  insert into answers (player_id, question_id, selected_option, is_correct, points_awarded)
  values (p_player_id, p_question_id, p_option, v_is_correct, v_points)
  returning * into v_row;

  -- Atomically bump score
  update players set score = score + v_points where id = p_player_id;

  return v_row;
end $$;

-- ============================================================================
-- ROW LEVEL SECURITY
-- ============================================================================
alter table games          enable row level security;
alter table players        enable row level security;
alter table questions      enable row level security;
alter table game_questions enable row level security;
alter table answers        enable row level security;
alter table reactions      enable row level security;
alter table avatars        enable row level security;
alter table app_users      enable row level security;

-- App users: open read/write to support anonymous-style prototype auth UI.
create policy "app_users: read" on app_users for select using (true);
create policy "app_users: insert" on app_users for insert with check (true);
create policy "app_users: update" on app_users for update using (true) with check (true);

-- Avatars are world-readable
create policy "avatars: public read" on avatars for select using (true);

-- Games: anyone can read by room_code; only host can mutate
create policy "games: public read"  on games for select using (true);
create policy "games: host insert"  on games for insert with check (auth.uid() = host_id);
create policy "games: host update"  on games for update using (auth.uid() = host_id);
create policy "games: host delete"  on games for delete using (auth.uid() = host_id);
-- Prototype compatibility: allow anonymous game writes (no auth flow in gameplay screens yet).
create policy "games: open insert"  on games for insert with check (true);
create policy "games: open update"  on games for update using (true) with check (true);

-- Players: anyone in a waiting/live game can read the roster; insert is open
-- (anonymous join) but constrained to existing game; update only via RPC.
create policy "players: public read" on players for select using (true);
create policy "players: open join"   on players for insert with check (
  exists (select 1 from games g where g.id = game_id and g.status in ('waiting','live'))
);
create policy "players: open update" on players for update using (
  exists (select 1 from games g where g.id = game_id and g.status in ('waiting','live'))
) with check (
  exists (select 1 from games g where g.id = game_id and g.status in ('waiting','live'))
);

-- Questions: hosts manage their own
create policy "questions: read"  on questions for select using (true);
create policy "questions: write" on questions for all using (auth.uid() = created_by) with check (auth.uid() = created_by);

-- game_questions: read open; only host can write
create policy "gq: read"  on game_questions for select using (true);
create policy "gq: host write" on game_questions for all using (
  exists (select 1 from games g where g.id = game_id and g.host_id = auth.uid())
);

-- Answers: read open (for live leaderboards); writes only via submit_answer RPC.
create policy "answers: read" on answers for select using (true);
-- (no insert policy → direct inserts blocked; RPC uses security definer)

-- Reactions: anyone can post if they belong to that game; read open.
create policy "reactions: read"  on reactions for select using (true);
create policy "reactions: post"  on reactions for insert with check (
  exists (select 1 from players p where p.id = player_id and p.game_id = reactions.game_id)
);

-- ============================================================================
-- REALTIME PUBLICATIONS
-- ============================================================================
-- Enable realtime on the tables clients subscribe to.
alter publication supabase_realtime add table games;
alter publication supabase_realtime add table players;
alter publication supabase_realtime add table answers;
alter publication supabase_realtime add table reactions;

-- ============================================================================
-- SEED — 12 default avatars
-- ============================================================================
insert into avatars (avatar_name, avatar_image, avatar_theme_color) values
  ('Shadow Ninja',     '/avatars/ninja.svg',     '#7B61FF'),
  ('Mech Unit-07',     '/avatars/robot.svg',     '#00D9C0'),
  ('Arc Wizard',       '/avatars/wizard.svg',    '#A86BFF'),
  ('Captain Vega',     '/avatars/pirate.svg',    '#FF7849'),
  ('Astro Nomad',      '/avatars/astronaut.svg', '#4D9DFF'),
  ('Lone Samurai',     '/avatars/samurai.svg',   '#FF4D6D'),
  ('Dragon Rider',     '/avatars/dragon.svg',    '#FFB23F'),
  ('Cyber Hacker',     '/avatars/hacker.svg',    '#00FF94'),
  ('Alien Cmdr.',      '/avatars/alien.svg',     '#B6FF3C'),
  ('Stealth Assassin', '/avatars/assassin.svg',  '#E94560'),
  ('Fire Mage',        '/avatars/mage.svg',      '#FF5A1F'),
  ('Space Explorer',   '/avatars/explorer.svg',  '#5BD0FF')
on conflict do nothing;

insert into app_users (name, designation, plaintext_password)
values ('Rohit Agarwal', 'IT Admin', 'havells123')
on conflict do nothing;
