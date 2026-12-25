-- HiFlight — « Mes voyages » : vols que le client déclare avoir réservés après être parti d'HiFlight.
-- À exécuter une seule fois dans Supabase > SQL Editor. Ne modifie aucune table existante.

create table if not exists public.trips (
  user_id uuid not null references auth.users(id) on delete cascade,
  trip_id text not null check (trip_id ~ '^[A-Z]{3}-[A-Z]{3}-\d{4}-\d{2}-\d{2}(-\d{4}-\d{2}-\d{2})?$'),
  from_code text not null check (from_code ~ '^[A-Z]{3}$'),
  from_name text not null check (char_length(from_name) <= 80),
  to_code text not null check (to_code ~ '^[A-Z]{3}$'),
  to_name text not null check (char_length(to_name) <= 80),
  depart_date date not null,
  return_date date check (return_date is null or return_date >= depart_date),
  seen_price numeric(8,2) check (seen_price is null or seen_price > 0),
  -- « declared » : dit par le client. « confirmed » / « cancelled » : réservés au serveur (suivi partenaire, à venir).
  status text not null default 'declared' check (status in ('declared', 'confirmed', 'cancelled')),
  booked_at timestamptz not null default now(),
  primary key (user_id, trip_id)
);

alter table public.trips enable row level security;
revoke all on table public.trips from anon, authenticated;
-- Le client lit, ajoute et retire ses voyages ; il ne peut pas écrire la colonne « status ».
grant select, delete on table public.trips to authenticated;
grant insert (user_id, trip_id, from_code, from_name, to_code, to_name, depart_date, return_date, seen_price, booked_at) on table public.trips to authenticated;

drop policy if exists "Users read own trips" on public.trips;
create policy "Users read own trips" on public.trips for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "Users insert own trips" on public.trips;
create policy "Users insert own trips" on public.trips for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "Users delete own trips" on public.trips;
create policy "Users delete own trips" on public.trips for delete to authenticated using ((select auth.uid()) = user_id);
