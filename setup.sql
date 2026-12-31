-- Paste into the Supabase SQL editor and press Run. Safe to run again.
create table if not exists public.scores (
  player uuid primary key,
  name text not null check (char_length(name) between 1 and 20),
  score int not null check (score between 1 and 99999),
  stars int not null,
  at timestamptz not null default now()
);
alter table public.scores drop constraint if exists scores_stars_check;
alter table public.scores add constraint scores_stars_check check (stars between 0 and 27);
alter table public.scores enable row level security;
revoke all on public.scores from anon, authenticated;

-- One json value, because Supabase cuts lists of rows off at 1000.
create or replace function public.all_scores(p_player uuid)
returns json language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(json_build_object('place', r.place, 'name', r.name, 'score', r.score, 'stars', r.stars, 'me', r.player = p_player) order by r.place), '[]'::json)
  from (select row_number() over (order by s.score desc, s.at) as place, s.* from public.scores s) r;
$$;

create or replace function public.submit_score(p_player uuid, p_name text, p_score int, p_stars int)
returns json language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.scores s where s.player <> p_player) >= 20000 then
    raise exception 'The board is full';
  end if;
  insert into public.scores as old (player, name, score, stars)
  values (p_player, btrim(p_name), p_score, p_stars)
  on conflict (player) do update set
    name = excluded.name,
    stars = case when excluded.score > old.score then excluded.stars else old.stars end,
    at = case when excluded.score > old.score then now() else old.at end,
    score = greatest(old.score, excluded.score);
  return public.all_scores(p_player);
end;
$$;

revoke execute on function public.all_scores(uuid) from public, authenticated;
revoke execute on function public.submit_score(uuid, text, int, int) from public, authenticated;
grant execute on function public.all_scores(uuid) to anon;
grant execute on function public.submit_score(uuid, text, int, int) to anon;
