-- HiFlight — vols favoris avec prix et alertes par e-mail.
-- À exécuter une seule fois dans Supabase > SQL Editor. Ne modifie aucune table existante.

create table if not exists public.flight_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  fav_id text not null check (fav_id ~ '^[A-Z]{3}-[A-Z]{3}-\d{4}-\d{2}-\d{2}$'),
  from_code text not null check (from_code ~ '^[A-Z]{3}$'),
  from_name text not null check (char_length(from_name) <= 80),
  to_code text not null check (to_code ~ '^[A-Z]{3}$'),
  to_name text not null check (char_length(to_name) <= 80),
  depart_date date not null,
  stops int not null default 0 check (stops between 0 and 5),
  duration text not null default '' check (char_length(duration) <= 20),
  link text check (link is null or char_length(link) <= 600),
  saved_price numeric(8,2) not null check (saved_price > 0),
  last_price numeric(8,2) not null check (last_price > 0),
  history jsonb not null default '[]'::jsonb,
  alert_enabled boolean not null default false,
  alert_threshold numeric(8,2) check (alert_threshold is null or alert_threshold > 0),
  last_checked_at timestamptz,
  last_alerted_price numeric(8,2),
  created_at timestamptz not null default now(),
  primary key (user_id, fav_id)
);

create index if not exists flight_favorites_alert_idx on public.flight_favorites (alert_enabled, depart_date);

alter table public.flight_favorites enable row level security;
revoke all on table public.flight_favorites from anon;
grant select, insert, update, delete on table public.flight_favorites to authenticated;

drop policy if exists "Users read own flight favorites" on public.flight_favorites;
create policy "Users read own flight favorites" on public.flight_favorites for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users insert own flight favorites" on public.flight_favorites;
create policy "Users insert own flight favorites" on public.flight_favorites for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own flight favorites" on public.flight_favorites;
create policy "Users update own flight favorites" on public.flight_favorites for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own flight favorites" on public.flight_favorites;
create policy "Users delete own flight favorites" on public.flight_favorites for delete to authenticated using ((select auth.uid()) = user_id);

-- Consentement aux alertes par e-mail (preuve RGPD : date + lien de désinscription personnel).
create table if not exists public.alert_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email_alerts boolean not null default false,
  consent_at timestamptz,
  unsubscribe_token uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now()
);

alter table public.alert_preferences enable row level security;
revoke all on table public.alert_preferences from anon;
grant select, insert, update on table public.alert_preferences to authenticated;

drop policy if exists "Users read own alert preferences" on public.alert_preferences;
create policy "Users read own alert preferences" on public.alert_preferences for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users insert own alert preferences" on public.alert_preferences;
create policy "Users insert own alert preferences" on public.alert_preferences for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users update own alert preferences" on public.alert_preferences;
create policy "Users update own alert preferences" on public.alert_preferences for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
