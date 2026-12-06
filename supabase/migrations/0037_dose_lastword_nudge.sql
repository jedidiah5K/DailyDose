-- Last Word "did you mean" (Job, 2026-12-06: "lil uzi. did you mean lil uzi vert? but only be so kind").
-- A wrong answer whose whole words start or end exactly one answer you haven't found yet ("lil uzi", "vert")
-- doesn't end the list: the server answers with that name instead. Three of these a day, then misses end lists as before.
-- Safe to run twice.

alter table public.dose_plays add column if not exists nudges smallint not null default 0;

-- typed words -> the one unfound answer they start or end, or null (two candidates = too vague to help)
create or replace function public.dose_lw_nudge(l jsonb, typed text, found jsonb) returns text
language sql immutable set search_path = '' as $$
  with w as (select public.dose_clean(typed) as w),
  m as (
    select distinct (i - 1)::int as k
    from jsonb_array_elements(l->'a') with ordinality x(names, i), jsonb_array_elements_text(names) s, w
    where length(w.w) >= 3 and not (found @> to_jsonb((i - 1)::int))
      and (public.dose_clean(s) like w.w || ' %' or public.dose_clean(s) like '% ' || w.w)
  )
  select case when count(*) = 1 then l->'a'->(min(k)::int)->>0 end from m
$$;
revoke all on function public.dose_lw_nudge(jsonb, text, jsonb) from public, anon, authenticated;

create or replace function public.dose_lastword_guess(p_k int, p_guess text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); today date := public.dose_today(); c jsonb; play public.dose_plays; g jsonb; n int; k int; cur int := -1;
  w text; r jsonb; pts int := 0; tot int := 0; res jsonb; ms int; better int; total int; hint text;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select content into c from public.dose_puzzles where game = 'lastword' and day = today and status = 'live';
  select * into play from public.dose_plays where user_id = uid and game = 'lastword' and day = today for update;
  if c is null or play.user_id is null then raise exception 'start first' using errcode = 'P0002'; end if;
  if play.finished_at is not null then return public.dose_lastword_state(c, play); end if;
  n := jsonb_array_length(c->'lists'); g := coalesce(play.guesses, '[]');
  while jsonb_array_length(g) < n loop g := g || '[[]]'::jsonb; end loop;
  for k in 0..n - 1 loop
    if not (public.dose_lw_walk(c->'lists'->k, g->k)->>'done')::boolean then cur := k; exit; end if;
  end loop;
  if p_k is distinct from cur then raise exception 'wrong list' using errcode = '22023'; end if;
  w := case when trim(coalesce(p_guess, '')) = '-' then '-' else left(trim(coalesce(p_guess, '')), 40) end;
  if w <> '-' and public.dose_clean(w) = '' then raise exception 'type an answer' using errcode = '22023'; end if;
  if jsonb_array_length(g->cur) >= 60 then w := '-'; end if;   -- no list is that long: stops endless repeats

  -- nearly there: say the name instead of ending the list (nothing is recorded, so retyping it counts)
  if w <> '-' and play.nudges < 3 and public.dose_lw_find(c->'lists'->cur, w) < 0 then
    hint := public.dose_lw_nudge(c->'lists'->cur, w, public.dose_lw_walk(c->'lists'->cur, g->cur)->'found');
    if hint is not null then
      update public.dose_plays set nudges = nudges + 1 where user_id = uid and game = 'lastword' and day = today;
      return public.dose_lastword_state(c, play) || jsonb_build_object('nudge', hint, 'nudges_left', 2 - play.nudges);
    end if;
  end if;

  g := jsonb_set(g, array[cur::text], (g->cur) || to_jsonb(w));

  if cur = n - 1 and (public.dose_lw_walk(c->'lists'->cur, g->cur)->>'done')::boolean then
    for k in 0..n - 1 loop
      r := public.dose_lw_walk(c->'lists'->k, g->k);
      pts := pts + jsonb_array_length(r->'found'); tot := tot + jsonb_array_length(c->'lists'->k->'a');
    end loop;
    ms := floor(extract(epoch from now() - play.started_at) * 1000);
    select count(*) filter (where (result->>'score')::int < pts or ((result->>'score')::int = pts and (result->>'ms')::int > ms)), count(*)
      into better, total from public.dose_plays where game = 'lastword' and day = today and finished_at is not null;
    res := jsonb_build_object('score', pts, 'of', tot, 'ms', ms,
      'got', (select jsonb_agg(jsonb_array_length(public.dose_lw_walk(l, g->(i - 1)::int)->'found')) from jsonb_array_elements(c->'lists') with ordinality x(l, i)),
      'sizes', (select jsonb_agg(jsonb_array_length(l->'a')) from jsonb_array_elements(c->'lists') l),
      'icons', (select jsonb_agg(l->'e') from jsonb_array_elements(c->'lists') l),
      'beat', case when total > 0 then round(100.0 * better / total) end, 'players', total + 1);
  end if;
  update public.dose_plays set guesses = g, result = res, finished_at = case when res is not null then now() end, won = case when res is not null then pts > 0 end
    where user_id = uid and game = 'lastword' and day = today;
  select * into play from public.dose_plays where user_id = uid and game = 'lastword' and day = today;
  return public.dose_lastword_state(c, play);
end $$;

revoke all on function public.dose_lastword_guess(int, text) from public, anon;
grant execute on function public.dose_lastword_guess(int, text) to authenticated;
