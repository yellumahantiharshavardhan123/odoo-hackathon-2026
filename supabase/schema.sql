create extension if not exists "pgcrypto";

create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null unique,
  avatar text,
  created_at timestamptz not null default now()
);

create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  title text not null,
  description text,
  start_date date not null,
  end_date date not null,
  status text not null default 'planning' check (status in ('planning', 'booked', 'active', 'completed', 'archived')),
  total_budget numeric(12,2) not null default 0 check (total_budget >= 0),
  cover_image text,
  created_at timestamptz not null default now(),
  constraint trips_date_order check (end_date >= start_date)
);

create table if not exists public.trip_stops (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  city_name text not null,
  country text not null,
  start_date date not null,
  end_date date not null,
  position integer not null default 0,
  constraint trip_stops_date_order check (end_date >= start_date)
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  stop_id uuid not null references public.trip_stops(id) on delete cascade,
  title text not null,
  category text not null check (category in ('Adventure', 'Food', 'Sightseeing', 'Shopping', 'Relaxation', 'Nightlife')),
  estimated_cost numeric(12,2) not null default 0 check (estimated_cost >= 0),
  duration integer not null default 60 check (duration > 0),
  notes text
);

create table if not exists public.budget_breakdown (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null unique references public.trips(id) on delete cascade,
  transport_cost numeric(12,2) not null default 0 check (transport_cost >= 0),
  accommodation_cost numeric(12,2) not null default 0 check (accommodation_cost >= 0),
  food_cost numeric(12,2) not null default 0 check (food_cost >= 0),
  activity_cost numeric(12,2) not null default 0 check (activity_cost >= 0),
  misc_cost numeric(12,2) not null default 0 check (misc_cost >= 0),
  total_cost numeric(12,2) generated always as (
    transport_cost + accommodation_cost + food_cost + activity_cost + misc_cost
  ) stored
);

create table if not exists public.shared_trips (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null unique references public.trips(id) on delete cascade,
  public_token text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.ai_generated_plans (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  prompt text not null,
  generated_data jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.packing_checklist (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  item_name text not null,
  category text not null default 'Misc' check (category in ('Clothing', 'Documents', 'Electronics', 'Essentials', 'Misc')),
  is_packed boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.trip_notes (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips(id) on delete cascade,
  title text not null,
  content text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.users add column if not exists name text not null default '';
alter table public.users add column if not exists email text not null default '';
alter table public.users add column if not exists avatar text;
alter table public.users add column if not exists created_at timestamptz not null default now();

alter table public.trips add column if not exists user_id uuid;
alter table public.trips add column if not exists title text not null default 'Untitled trip';
alter table public.trips add column if not exists description text;
alter table public.trips add column if not exists start_date date not null default current_date;
alter table public.trips add column if not exists end_date date not null default current_date;
alter table public.trips add column if not exists status text not null default 'planning';
alter table public.trips add column if not exists total_budget numeric(12,2) not null default 0;
alter table public.trips add column if not exists cover_image text;
alter table public.trips add column if not exists created_at timestamptz not null default now();

alter table public.trip_stops add column if not exists trip_id uuid;
alter table public.trip_stops add column if not exists city_name text not null default '';
alter table public.trip_stops add column if not exists country text not null default '';
alter table public.trip_stops add column if not exists start_date date not null default current_date;
alter table public.trip_stops add column if not exists end_date date not null default current_date;
alter table public.trip_stops add column if not exists position integer not null default 0;

alter table public.activities add column if not exists stop_id uuid;
alter table public.activities add column if not exists title text not null default '';
alter table public.activities add column if not exists category text not null default 'Sightseeing';
alter table public.activities add column if not exists estimated_cost numeric(12,2) not null default 0;
alter table public.activities add column if not exists duration integer not null default 60;
alter table public.activities add column if not exists notes text;

alter table public.budget_breakdown add column if not exists trip_id uuid;
alter table public.budget_breakdown add column if not exists transport_cost numeric(12,2) not null default 0;
alter table public.budget_breakdown add column if not exists accommodation_cost numeric(12,2) not null default 0;
alter table public.budget_breakdown add column if not exists food_cost numeric(12,2) not null default 0;
alter table public.budget_breakdown add column if not exists activity_cost numeric(12,2) not null default 0;
alter table public.budget_breakdown add column if not exists misc_cost numeric(12,2) not null default 0;
alter table public.budget_breakdown add column if not exists total_cost numeric(12,2) generated always as (
  transport_cost + accommodation_cost + food_cost + activity_cost + misc_cost
) stored;

alter table public.shared_trips add column if not exists trip_id uuid;
alter table public.shared_trips add column if not exists public_token text;
alter table public.shared_trips add column if not exists created_at timestamptz not null default now();

alter table public.ai_generated_plans add column if not exists trip_id uuid;
alter table public.ai_generated_plans add column if not exists prompt text not null default '';
alter table public.ai_generated_plans add column if not exists generated_data jsonb not null default '{}'::jsonb;
alter table public.ai_generated_plans add column if not exists created_at timestamptz not null default now();

alter table public.packing_checklist add column if not exists trip_id uuid;
alter table public.packing_checklist add column if not exists item_name text not null default '';
alter table public.packing_checklist add column if not exists category text not null default 'Misc';
alter table public.packing_checklist add column if not exists is_packed boolean not null default false;
alter table public.packing_checklist add column if not exists created_at timestamptz not null default now();

alter table public.trip_notes add column if not exists trip_id uuid;
alter table public.trip_notes add column if not exists title text not null default '';
alter table public.trip_notes add column if not exists content text not null default '';
alter table public.trip_notes add column if not exists created_at timestamptz not null default now();
alter table public.trip_notes add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'users_id_fkey' and conrelid = 'public.users'::regclass
  ) then
    alter table public.users
      add constraint users_id_fkey foreign key (id) references auth.users(id) on delete cascade not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'trips_user_id_fkey' and conrelid = 'public.trips'::regclass
  ) then
    alter table public.trips
      add constraint trips_user_id_fkey foreign key (user_id) references public.users(id) on delete cascade not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'trip_stops_trip_id_fkey' and conrelid = 'public.trip_stops'::regclass
  ) then
    alter table public.trip_stops
      add constraint trip_stops_trip_id_fkey foreign key (trip_id) references public.trips(id) on delete cascade not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'activities_stop_id_fkey' and conrelid = 'public.activities'::regclass
  ) then
    alter table public.activities
      add constraint activities_stop_id_fkey foreign key (stop_id) references public.trip_stops(id) on delete cascade not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'budget_breakdown_trip_id_fkey' and conrelid = 'public.budget_breakdown'::regclass
  ) then
    alter table public.budget_breakdown
      add constraint budget_breakdown_trip_id_fkey foreign key (trip_id) references public.trips(id) on delete cascade not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'shared_trips_trip_id_fkey' and conrelid = 'public.shared_trips'::regclass
  ) then
    alter table public.shared_trips
      add constraint shared_trips_trip_id_fkey foreign key (trip_id) references public.trips(id) on delete cascade not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'ai_generated_plans_trip_id_fkey' and conrelid = 'public.ai_generated_plans'::regclass
  ) then
    alter table public.ai_generated_plans
      add constraint ai_generated_plans_trip_id_fkey foreign key (trip_id) references public.trips(id) on delete cascade not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'packing_checklist_trip_id_fkey' and conrelid = 'public.packing_checklist'::regclass
  ) then
    alter table public.packing_checklist
      add constraint packing_checklist_trip_id_fkey foreign key (trip_id) references public.trips(id) on delete cascade not valid;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'trip_notes_trip_id_fkey' and conrelid = 'public.trip_notes'::regclass
  ) then
    alter table public.trip_notes
      add constraint trip_notes_trip_id_fkey foreign key (trip_id) references public.trips(id) on delete cascade not valid;
  end if;
end;
$$;

create index if not exists trips_user_id_idx on public.trips(user_id);
create index if not exists trip_stops_trip_id_position_idx on public.trip_stops(trip_id, position);
create index if not exists activities_stop_id_idx on public.activities(stop_id);
create index if not exists shared_trips_public_token_idx on public.shared_trips(public_token);
create index if not exists packing_checklist_trip_id_created_idx on public.packing_checklist(trip_id, created_at);
create index if not exists trip_notes_trip_id_updated_idx on public.trip_notes(trip_id, updated_at desc);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, name, email, avatar)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    new.email,
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
    set name = excluded.name,
        email = excluded.email,
        avatar = excluded.avatar;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.users enable row level security;
alter table public.trips enable row level security;
alter table public.trip_stops enable row level security;
alter table public.activities enable row level security;
alter table public.budget_breakdown enable row level security;
alter table public.shared_trips enable row level security;
alter table public.ai_generated_plans enable row level security;
alter table public.packing_checklist enable row level security;
alter table public.trip_notes enable row level security;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.users to authenticated;
grant select, insert, update, delete on public.trips to authenticated;
grant select, insert, update, delete on public.trip_stops to authenticated;
grant select, insert, update, delete on public.activities to authenticated;
grant select, insert, update, delete on public.budget_breakdown to authenticated;
grant select, insert, update, delete on public.shared_trips to authenticated;
grant select, insert, update, delete on public.ai_generated_plans to authenticated;
grant select, insert, update, delete on public.packing_checklist to authenticated;
grant select, insert, update, delete on public.trip_notes to authenticated;

drop policy if exists "Users can read own profile" on public.users;
drop policy if exists "Users can update own profile" on public.users;
drop policy if exists "Users can insert own profile" on public.users;
drop policy if exists "Trip owners can read trips" on public.trips;
drop policy if exists "Trip owners can insert trips" on public.trips;
drop policy if exists "Trip owners can update trips" on public.trips;
drop policy if exists "Trip owners can delete trips" on public.trips;
drop policy if exists "Trip owners can read stops" on public.trip_stops;
drop policy if exists "Trip owners can insert stops" on public.trip_stops;
drop policy if exists "Trip owners can update stops" on public.trip_stops;
drop policy if exists "Trip owners can delete stops" on public.trip_stops;
drop policy if exists "Trip owners can read activities" on public.activities;
drop policy if exists "Trip owners can insert activities" on public.activities;
drop policy if exists "Trip owners can update activities" on public.activities;
drop policy if exists "Trip owners can delete activities" on public.activities;
drop policy if exists "Trip owners can manage budget" on public.budget_breakdown;
drop policy if exists "Trip owners can manage shares" on public.shared_trips;
drop policy if exists "Trip owners can manage AI plans" on public.ai_generated_plans;
drop policy if exists "Trip owners can manage packing checklist" on public.packing_checklist;
drop policy if exists "Trip owners can manage notes" on public.trip_notes;

create policy "Users can read own profile" on public.users
  for select to authenticated using (auth.uid() = id);
create policy "Users can update own profile" on public.users
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users can insert own profile" on public.users
  for insert to authenticated with check (auth.uid() = id);

create policy "Trip owners can read trips" on public.trips
  for select to authenticated using (auth.uid() = user_id);
create policy "Trip owners can insert trips" on public.trips
  for insert to authenticated with check (auth.uid() = user_id);
create policy "Trip owners can update trips" on public.trips
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Trip owners can delete trips" on public.trips
  for delete to authenticated using (auth.uid() = user_id);

create policy "Trip owners can read stops" on public.trip_stops
  for select to authenticated using (exists (
    select 1 from public.trips t where t.id = trip_stops.trip_id and t.user_id = auth.uid()
  ));
create policy "Trip owners can insert stops" on public.trip_stops
  for insert to authenticated with check (exists (
    select 1 from public.trips t where t.id = trip_stops.trip_id and t.user_id = auth.uid()
  ));
create policy "Trip owners can update stops" on public.trip_stops
  for update to authenticated using (exists (
    select 1 from public.trips t where t.id = trip_stops.trip_id and t.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.trips t where t.id = trip_stops.trip_id and t.user_id = auth.uid()
  ));
create policy "Trip owners can delete stops" on public.trip_stops
  for delete to authenticated using (exists (
    select 1 from public.trips t where t.id = trip_stops.trip_id and t.user_id = auth.uid()
  ));

create policy "Trip owners can read activities" on public.activities
  for select to authenticated using (exists (
    select 1 from public.trip_stops s
    join public.trips t on t.id = s.trip_id
    where s.id = activities.stop_id and t.user_id = auth.uid()
  ));
create policy "Trip owners can insert activities" on public.activities
  for insert to authenticated with check (exists (
    select 1 from public.trip_stops s
    join public.trips t on t.id = s.trip_id
    where s.id = activities.stop_id and t.user_id = auth.uid()
  ));
create policy "Trip owners can update activities" on public.activities
  for update to authenticated using (exists (
    select 1 from public.trip_stops s
    join public.trips t on t.id = s.trip_id
    where s.id = activities.stop_id and t.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.trip_stops s
    join public.trips t on t.id = s.trip_id
    where s.id = activities.stop_id and t.user_id = auth.uid()
  ));
create policy "Trip owners can delete activities" on public.activities
  for delete to authenticated using (exists (
    select 1 from public.trip_stops s
    join public.trips t on t.id = s.trip_id
    where s.id = activities.stop_id and t.user_id = auth.uid()
  ));

create policy "Trip owners can manage budget" on public.budget_breakdown
  for all to authenticated using (exists (
    select 1 from public.trips t where t.id = budget_breakdown.trip_id and t.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.trips t where t.id = budget_breakdown.trip_id and t.user_id = auth.uid()
  ));

create policy "Trip owners can manage shares" on public.shared_trips
  for all to authenticated using (exists (
    select 1 from public.trips t where t.id = shared_trips.trip_id and t.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.trips t where t.id = shared_trips.trip_id and t.user_id = auth.uid()
  ));

create policy "Trip owners can manage AI plans" on public.ai_generated_plans
  for all to authenticated using (exists (
    select 1 from public.trips t where t.id = ai_generated_plans.trip_id and t.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.trips t where t.id = ai_generated_plans.trip_id and t.user_id = auth.uid()
  ));

create policy "Trip owners can manage packing checklist" on public.packing_checklist
  for all to authenticated using (exists (
    select 1 from public.trips t where t.id = packing_checklist.trip_id and t.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.trips t where t.id = packing_checklist.trip_id and t.user_id = auth.uid()
  ));

create policy "Trip owners can manage notes" on public.trip_notes
  for all to authenticated using (exists (
    select 1 from public.trips t where t.id = trip_notes.trip_id and t.user_id = auth.uid()
  )) with check (exists (
    select 1 from public.trips t where t.id = trip_notes.trip_id and t.user_id = auth.uid()
  ));

create or replace function public.get_shared_trip_by_token(token text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'share', to_jsonb(st),
    'trip', to_jsonb(t),
    'budget_breakdown', coalesce(to_jsonb(bb), 'null'::jsonb),
    'trip_stops', coalesce((
      select jsonb_agg(
        to_jsonb(s) || jsonb_build_object(
          'activities', coalesce((
            select jsonb_agg(to_jsonb(a) order by a.title)
            from public.activities a
            where a.stop_id = s.id
          ), '[]'::jsonb)
        )
        order by s.position
      )
      from public.trip_stops s
      where s.trip_id = t.id
    ), '[]'::jsonb)
  )
  from public.shared_trips st
  join public.trips t on t.id = st.trip_id
  left join public.budget_breakdown bb on bb.trip_id = t.id
  where st.public_token = token
  limit 1;
$$;

grant execute on function public.get_shared_trip_by_token(text) to anon, authenticated;

notify pgrst, 'reload schema';
