-- Last Word "did you mean", take 2 (Job, 2026-12-06: "5x better and smoother and less easy to get by").
-- Catches more honest near-misses:
--   * part of the name, whole words, at either end ("lil uzi", "uzi vert"), as before
--   * the name typed without spaces or cut short ("liluzi" -> Lil Uzi Vert)
--   * a typo one step past what's accepted outright ("lil uzzi vurt", "mercurie")
-- Harder to fish with:
--   * what you typed must cover at least half the name's letters ("vert" alone no longer works for Lil Uzi Vert)
--   * at least 4 letters, and only one unfound answer may match (two candidates = no help)
--   * still three a day, and never the same answer twice
-- Safe to run twice.

create or replace function public.dose_lw_nudge(l jsonb, typed text, found jsonb, seen jsonb default '[]') returns text
language sql immutable set search_path = '' as $$
  with w as (select public.dose_clean(typed) as w, replace(public.dose_clean(typed), ' ', '') as wn),
  c as (
    select (i - 1)::int as k, public.dose_clean(s) as s, replace(public.dose_clean(s), ' ', '') as sn
    from jsonb_array_elements(l->'a') with ordinality x(names, i), jsonb_array_elements_text(names) s
    where not (found @> to_jsonb((i - 1)::int)) and not (seen @> to_jsonb(l->'a'->(i - 1)::int->>0))
  ),
  m as (
    select distinct c.k from c, w
    where length(w.wn) >= 4 and length(w.wn) * 2 >= length(c.sn)
      and (c.s like w.w || ' %' or c.s like '% ' || w.w                                   -- whole words at either end
        or (c.sn like w.wn || '%' and length(w.wn) >= 5)                                -- no spaces / cut short
        or (length(c.sn) >= 5 and c.sn !~ '[0-9]'                                       -- one step past the typo rule
            and extensions.levenshtein(c.sn, w.wn) = case when length(c.sn) >= 6 then 3 else 2 end))
  )
  select case when count(*) = 1 then l->'a'->(min(k))->>0 end from m
$$;
revoke all on function public.dose_lw_nudge(jsonb, text, jsonb, jsonb) from public, anon, authenticated;
drop function if exists public.dose_lw_nudge(jsonb, text, jsonb);

-- remember which names were suggested (dose_plays.nudged), so one answer can't be fished for twice
alter table public.dose_plays add column if not exists nudged jsonb not null default '[]';

do $$
declare d text; e text;
begin
  d := pg_get_functiondef('public.dose_lastword_guess(int, text)'::regprocedure);
  e := replace(d, 'public.dose_lw_nudge(c->''lists''->cur, w, public.dose_lw_walk(c->''lists''->cur, g->cur)->''found'')',
                  'public.dose_lw_nudge(c->''lists''->cur, w, public.dose_lw_walk(c->''lists''->cur, g->cur)->''found'', play.nudged)');
  e := replace(e, 'set nudges = nudges + 1 where', 'set nudges = nudges + 1, nudged = nudged || to_jsonb(hint) where');
  if e = d and d not like '%play.nudged)%' then raise exception 'dose_lastword_guess: pattern not found'; end if;
  execute e;
end $$;
