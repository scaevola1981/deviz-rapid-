-- Migrare securizată pentru rapoartele de testare (DevizRapid)
-- Politică: RLS INSERT-only pentru rolul public (anon / authenticated).
-- Testerii pot doar trimite feedback; NU pot citi, modifica sau șterge rapoartele altora.

create table if not exists public.tester_feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  tester_name text check (tester_name is null or char_length(tester_name) <= 80),
  tested_areas text[] not null default '{}' check (cardinality(tested_areas) <= 10),
  rating smallint check (rating is null or rating between 1 and 5),
  what_works text check (what_works is null or char_length(what_works) <= 1500),
  what_doesnt_work text check (what_doesnt_work is null or char_length(what_doesnt_work) <= 1500),
  feature_ideas text check (feature_ideas is null or char_length(feature_ideas) <= 1500),
  app_version text not null check (char_length(app_version) between 1 and 40),
  current_tab text not null check (char_length(current_tab) between 1 and 40),
  device_info text not null check (char_length(device_info) between 1 and 120),
  status text not null default 'nou' check (status in ('nou', 'in_lucru', 'rezolvat', 'respins'))
);

alter table public.tester_feedback enable row level security;

revoke all on table public.tester_feedback from anon, authenticated;
grant insert on table public.tester_feedback to anon, authenticated;

drop policy if exists allow_public_feedback_insert on public.tester_feedback;

create policy allow_public_feedback_insert
  on public.tester_feedback
  for insert
  to anon, authenticated
  with check (
    status = 'nou'
    and (
      cardinality(tested_areas) > 0
      or rating is not null
      or length(trim(coalesce(what_works, ''))) > 0
      or length(trim(coalesce(what_doesnt_work, ''))) > 0
      or length(trim(coalesce(feature_ideas, ''))) > 0
    )
  );
