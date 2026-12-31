-- Paste into the Supabase SQL editor and press Run. Safe to run again.
create table if not exists public.scores (
  board text not null check (board ~ '^[a-z0-9-]{1,24}$'),
  player uuid not null,
  name text not null check (char_length(name) between 1 and 20),
  score int not null check (score between 1 and 99999),
  stars int not null check (stars between 0 and 18),
  at timestamptz not null default now(),
  primary key (board, player)
);
alter table public.scores enable row level security;
revoke all on public.scores from anon, authenticated;

create or replace function public.top_scores(p_board text, p_player uuid)
returns table (place bigint, name text, score int, stars int, me boolean)
language sql stable security definer set search_path = '' as $$
  select * from (
    select row_number() over (order by s.score desc, s.at) as place, s.name, s.score, s.stars, s.player = p_player as me
    from public.scores s where s.board = p_board
  ) ranked where ranked.place <= 20 or ranked.me order by ranked.place;
$$;

create or replace function public.submit_score(p_board text, p_player uuid, p_name text, p_score int, p_stars int)
returns table (place bigint, name text, score int, stars int, me boolean)
language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.scores s where s.board = p_board and s.player <> p_player) >= 5000 then
    raise exception 'This board is full';
  end if;
  insert into public.scores as old (board, player, name, score, stars)
  values (p_board, p_player, btrim(p_name), p_score, p_stars)
  on conflict on constraint scores_pkey do update set
    name = excluded.name,
    stars = case when excluded.score > old.score then excluded.stars else old.stars end,
    at = case when excluded.score > old.score then now() else old.at end,
    score = greatest(old.score, excluded.score);
  return query select * from public.top_scores(p_board, p_player);
end;
$$;

revoke execute on function public.top_scores(text, uuid) from public, authenticated;
revoke execute on function public.submit_score(text, uuid, text, int, int) from public, authenticated;
grant execute on function public.top_scores(text, uuid) to anon;
grant execute on function public.submit_score(text, uuid, text, int, int) to anon;
