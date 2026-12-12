-- ═══════════════════════════════════════════════════════════════════════════
-- NexusGG — Production Schema (Supabase / Postgres 15+)
-- Developed by @SELAHH
-- Tables, indexes, triggers, Row-Level Security and Realtime publication.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists "pgcrypto";

-- ───────────────────────────── 1. profiles ─────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text unique,
  display_name text,
  birth_date date,
  is_pro boolean not null default false,
  stripe_customer_id text,
  subscription_tier text not null default 'free'
    check (subscription_tier in ('free','pro_monthly','pro_yearly')),
  daily_ai_messages_used int not null default 0,
  last_message_reset date not null default current_date,
  region text check (region in ('NAC','NAE','NAW','EU','BR','OCE','ASIA','ME')),
  city text,
  estimated_ping int,
  platform text check (platform in ('PC','PS5','Xbox','Switch','Mobile')),
  input_type text check (input_type in ('KBM','Controller','Claw','Hybrid')),
  primary_role text check (primary_role in ('IGL','Fragger','Support','2-in-1','3-in-1')),
  daily_available_hours numeric(4,2) default 3,
  weekly_available_hours numeric(5,2) default 21,
  goal_1_year text,
  goal_monthly text,
  goal_weekly text,
  starting_season text,
  favorite_season text not null default 'C2S4',
  favorite_season_wallpaper_url text,
  equipped_skin_id text,
  equipped_skin_name text,
  equipped_skin_image text,
  equipped_backbling_id text,
  equipped_pickaxe_id text,
  equipped_wrap_id text,
  voice_gender text not null default 'male' check (voice_gender in ('male','female')),
  voice_accent text not null default 'en-US' check (voice_accent in ('en-US','en-GB','es-MX','es-ES')),
  voice_enabled boolean not null default true,
  demo_mode boolean not null default true,
  created_at timestamptz not null default now(),
  -- 13+ age gate (official FNCS eligibility)
  constraint profiles_age_gate check (birth_date is null or birth_date <= (current_date - interval '13 years'))
);

-- ───────────────────────────── 2. linked_accounts ─────────────────────────────
create table if not exists public.linked_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  provider text not null check (provider in ('epic','psn','xbox','nintendo','fortnitetracker')),
  external_account_id text,
  external_username text not null,
  verified boolean not null default false,
  last_synced_at timestamptz,
  unique (user_id, provider)
);

-- ───────────────────────────── 3. player_stats_snapshots ─────────────────────────────
create table if not exists public.player_stats_snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  synced_date date not null default current_date,
  current_pr int not null default 0,
  regional_pr_rank int,
  earnings_usd numeric(12,2) not null default 0,
  ranked_tier text,
  unreal_win_rate numeric(5,2),
  kd_ratio numeric(6,2),
  matches_played int,
  scrim_tier text,
  manuscrims_ladder_points int,
  unique (user_id, synced_date)
);

-- ───────────────────────────── 4. pr_decay_events ─────────────────────────────
create table if not exists public.pr_decay_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tournament_name text not null,
  placement int not null check (placement > 0),
  pr_earned int not null check (pr_earned >= 0),
  event_date date not null,
  decay_start_date date generated always as ((event_date + interval '4 months')::date) stored,
  expiration_date date generated always as ((event_date + interval '18 months')::date) stored
);

-- ───────────────────────────── 5. daily_grind_logs ─────────────────────────────
create table if not exists public.daily_grind_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  log_date date not null default current_date,
  pillar text not null check (pillar in ('aim_trainer','fighting_creative','ranked_wkey','scrims','vod_review')),
  minutes_logged int not null check (minutes_logged between 0 and 1440),
  session_single_focus text,
  focus_executed boolean,
  notes text,
  intensity_level int not null default 0 check (intensity_level between 0 and 4),
  created_at timestamptz not null default now()
);

-- ───────────────────────────── 6. match_and_vod_logs ─────────────────────────────
create table if not exists public.match_and_vod_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('Ranked','Scrim','Tournament','Creative_1v1','Tokens')),
  placement int,
  eliminations int not null default 0,
  match_duration_minutes int,
  died_within_20_min_streak int not null default 0,
  mistake_tags text[] not null default '{}',
  root_cause_10s_before_death text,
  clip_url text,
  ai_vod_analysis jsonb,
  created_at timestamptz not null default now()
);

-- ───────────────────────────── 7. squads ─────────────────────────────
create table if not exists public.squad_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  friend_epic_id text,
  friend_username text not null,
  friend_skin_image text,
  friend_pr int not null default 0,
  friend_weekly_hours numeric(5,2) not null default 0,
  status text not null default 'imported' check (status in ('imported','invited','active'))
);

create table if not exists public.squad_rosters (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  squad_name text not null,
  mode text not null check (mode in ('Duo','Trio')),
  member_ids uuid[] not null default '{}',
  assigned_roles jsonb not null default '{}'::jsonb,
  shared_drop_poi text
);

-- ───────────────────────────── 8. drop_maps_and_routes ─────────────────────────────
create table if not exists public.drop_maps_and_routes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  poi_name text not null,
  playstyle_fit text check (playstyle_fit in ('Off-Spawn Aggro','Balanced','Dead-Side Endgame')),
  glider_markers jsonb not null default '[]'::jsonb,
  loot_waypoints jsonb not null default '[]'::jsonb,
  farm_nodes jsonb not null default '[]'::jsonb,
  storm_sickness_plan jsonb not null default '{}'::jsonb
);

-- ───────────────────────────── 9. hardware_and_binds ─────────────────────────────
create table if not exists public.hardware_and_binds (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  cpu text, gpu text, ram text,
  monitor_hz int,
  router_setup text,
  binds_json jsonb not null default '{}'::jsonb,
  sensitivity_json jsonb not null default '{}'::jsonb,
  compared_pro text,
  ai_optimization_report jsonb
);

-- ───────────────────────────── 10. coach ─────────────────────────────
create table if not exists public.coach_channels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  slug text not null check (slug in ('pre-game-briefing','live-match-comms','vod-review-room','pro-strats-lab','duo-trio-war-room')),
  title text not null,
  description text,
  unique (user_id, slug)
);

create table if not exists public.coach_messages (
  id uuid primary key default gen_random_uuid(),
  channel_id uuid not null references public.coach_channels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  sender text not null check (sender in ('user','nexus_coach')),
  content text not null,
  voice_audio_played boolean not null default false,
  structured_playbook_card jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.coach_memory_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles(id) on delete cascade,
  recurring_leaks jsonb not null default '[]'::jsonb,
  mastered_skills text[] not null default '{}',
  active_weekly_directive text,
  evolution_cycle_count int not null default 0,
  last_evolved_at timestamptz
);

-- ───────────────────────────── Indexes ─────────────────────────────
create index if not exists idx_grind_user_date on public.daily_grind_logs (user_id, log_date desc);
create index if not exists idx_match_user_created on public.match_and_vod_logs (user_id, created_at desc);
create index if not exists idx_match_tags on public.match_and_vod_logs using gin (mistake_tags);
create index if not exists idx_stats_user_date on public.player_stats_snapshots (user_id, synced_date desc);
create index if not exists idx_pr_user_date on public.pr_decay_events (user_id, event_date desc);
create index if not exists idx_pr_decay on public.pr_decay_events (decay_start_date, expiration_date);
create index if not exists idx_msgs_channel_created on public.coach_messages (channel_id, created_at);
create index if not exists idx_squad_conn_user on public.squad_connections (user_id);
create index if not exists idx_roster_members on public.squad_rosters using gin (member_ids);
create index if not exists idx_drop_user on public.drop_maps_and_routes (user_id);

-- ───────────────────────────── Auto-create profile + channels + memory on signup ─────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_birth date := nullif(new.raw_user_meta_data->>'birth_date','')::date;
begin
  if v_birth is not null and v_birth > (current_date - interval '13 years') then
    raise exception 'NexusGG requires players to be 13 or older (FNCS eligibility).';
  end if;

  insert into public.profiles (id, username, display_name, birth_date)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1) || '_' || substr(new.id::text, 1, 4)),
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)),
    v_birth
  ) on conflict (id) do nothing;

  insert into public.coach_channels (user_id, slug, title, description) values
    (new.id, 'pre-game-briefing', '#pre-game-briefing', 'Single focus, warm-up check, drop plan, pre-cup game plan'),
    (new.id, 'live-match-comms', '#live-match-comms', 'Between-game resets, queue timing, final-game greed calls'),
    (new.id, 'vod-review-room', '#vod-review-room', 'Clips, 10-seconds-before-death logs, drill assignments'),
    (new.id, 'pro-strats-lab', '#pro-strats-lab', '6 Pillars + Fighting Iceberg deep Q&A'),
    (new.id, 'duo-trio-war-room', '#duo-trio-war-room', 'Combined stats, role balance, carry plans')
  on conflict do nothing;

  insert into public.coach_memory_profiles (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Daily AI message counter reset (called by the chat API before each message)
create or replace function public.consume_ai_message(p_limit int default 3)
returns table (allowed boolean, used int) language plpgsql security definer set search_path = public as $$
declare v_used int; v_pro boolean;
begin
  update public.profiles
     set daily_ai_messages_used = case when last_message_reset < current_date then 0 else daily_ai_messages_used end,
         last_message_reset = current_date
   where id = auth.uid();
  select daily_ai_messages_used, is_pro into v_used, v_pro from public.profiles where id = auth.uid();
  -- Only a real (Stripe-verified) Pro subscription is unlimited; demo mode is served by the simulation engine.
  if v_pro then
    update public.profiles set daily_ai_messages_used = daily_ai_messages_used + 1 where id = auth.uid();
    return query select true, v_used + 1; return;
  end if;
  if v_used >= p_limit then return query select false, v_used; return; end if;
  update public.profiles set daily_ai_messages_used = daily_ai_messages_used + 1 where id = auth.uid();
  return query select true, v_used + 1;
end $$;

-- Users must never self-grant Pro: block client writes to billing columns.
create or replace function public.protect_billing_columns()
returns trigger language plpgsql as $$
begin
  if auth.role() = 'authenticated' then
    new.is_pro := old.is_pro;
    new.subscription_tier := old.subscription_tier;
    new.stripe_customer_id := old.stripe_customer_id;
  end if;
  return new;
end $$;

drop trigger if exists trg_protect_billing on public.profiles;
create trigger trg_protect_billing before update on public.profiles
  for each row execute function public.protect_billing_columns();

-- ───────────────────────────── Row-Level Security ─────────────────────────────
alter table public.profiles enable row level security;
alter table public.linked_accounts enable row level security;
alter table public.player_stats_snapshots enable row level security;
alter table public.pr_decay_events enable row level security;
alter table public.daily_grind_logs enable row level security;
alter table public.match_and_vod_logs enable row level security;
alter table public.squad_connections enable row level security;
alter table public.squad_rosters enable row level security;
alter table public.drop_maps_and_routes enable row level security;
alter table public.hardware_and_binds enable row level security;
alter table public.coach_channels enable row level security;
alter table public.coach_messages enable row level security;
alter table public.coach_memory_profiles enable row level security;

-- profiles: own row full access; squadmates can read basic profile
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles for select using (
  auth.uid() = id
  or exists (
    select 1 from public.squad_rosters r
    where (r.owner_id = auth.uid() or auth.uid() = any(r.member_ids))
      and (r.owner_id = profiles.id or profiles.id = any(r.member_ids))
  )
);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

-- Generic owner-only policies for user_id tables
do $$
declare t text;
begin
  foreach t in array array[
    'linked_accounts','player_stats_snapshots','pr_decay_events','daily_grind_logs',
    'match_and_vod_logs','squad_connections','drop_maps_and_routes','hardware_and_binds',
    'coach_channels','coach_messages','coach_memory_profiles'
  ] loop
    execute format('drop policy if exists "%1$s_owner_all" on public.%1$I', t);
    execute format(
      'create policy "%1$s_owner_all" on public.%1$I for all using (auth.uid() = user_id) with check (auth.uid() = user_id)', t);
  end loop;
end $$;

-- Squadmates may read each other's grind logs + stats (duo/trio accountability)
drop policy if exists "grind_squad_read" on public.daily_grind_logs;
create policy "grind_squad_read" on public.daily_grind_logs for select using (
  exists (select 1 from public.squad_rosters r
          where (r.owner_id = auth.uid() or auth.uid() = any(r.member_ids))
            and (r.owner_id = daily_grind_logs.user_id or daily_grind_logs.user_id = any(r.member_ids)))
);
drop policy if exists "stats_squad_read" on public.player_stats_snapshots;
create policy "stats_squad_read" on public.player_stats_snapshots for select using (
  exists (select 1 from public.squad_rosters r
          where (r.owner_id = auth.uid() or auth.uid() = any(r.member_ids))
            and (r.owner_id = player_stats_snapshots.user_id or player_stats_snapshots.user_id = any(r.member_ids)))
);

-- squad_rosters: owner full control, members read
drop policy if exists "roster_owner_all" on public.squad_rosters;
create policy "roster_owner_all" on public.squad_rosters for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
drop policy if exists "roster_member_read" on public.squad_rosters;
create policy "roster_member_read" on public.squad_rosters for select using (auth.uid() = any(member_ids));

-- ───────────────────────────── Realtime ─────────────────────────────
do $$ begin
  alter publication supabase_realtime add table public.coach_messages;
exception when others then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.daily_grind_logs;
exception when others then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.squad_rosters;
exception when others then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.coach_memory_profiles;
exception when others then null; end $$;
