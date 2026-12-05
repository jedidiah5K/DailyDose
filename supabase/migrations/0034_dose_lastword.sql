-- Last Word (Job, 2026-12-05): replaces The Shot on home. Three closed lists a day ("The planets").
-- Keep naming them; one wrong answer ends that list, a repeat costs nothing, '-' means "I'm out".
-- Score = answers found across the three lists. The full lists stay on the server until a list ends.
-- Also lets 'lastword' and 'warmer' into dose_plays. Safe to run twice.

alter table public.dose_plays drop constraint if exists dose_plays_game_check;
alter table public.dose_plays add constraint dose_plays_game_check check (game = any (array['vault','rewire','hunch','drop','meld','last','tangle','cipher','ladder','link','anagram','bluff','zoom','echo','blend','rush','shot','hilo','emoji','imposter','lastword','warmer']));

-- typed text -> index of the answer it names (exact spelling first, then a small typo), or -1
create or replace function public.dose_lw_find(l jsonb, typed text) returns int
language sql immutable set search_path = '' as $$
  with a as (
    select i - 1 as k, public.dose_clean(s) as s
    from jsonb_array_elements(l->'a') with ordinality x(names, i), jsonb_array_elements_text(names) s
  ), w as (select public.dose_clean(typed) as w)
  select coalesce(
    (select min(k) from a, w where a.s = w.w),
    (select min(k) from a, w where w.w <> '' and public.dose_typo_ok(a.s, w.w)),
    -1)::int
$$;
revoke all on function public.dose_lw_find(jsonb, text) from public, anon, authenticated;

-- replays one list's guesses: which answers were found (in order), whether it's over, and the miss
create or replace function public.dose_lw_walk(l jsonb, t jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare found int[] := '{}'; w text; k int; n int := jsonb_array_length(l->'a');
begin
  for w in select x from jsonb_array_elements_text(coalesce(t, '[]')) x loop
    if w = '-' then return jsonb_build_object('found', to_jsonb(found), 'done', true, 'miss', null); end if;
    k := public.dose_lw_find(l, w);
    if k < 0 then return jsonb_build_object('found', to_jsonb(found), 'done', true, 'miss', w); end if;
    if not k = any(found) then found := found || k; end if;
    if cardinality(found) = n then return jsonb_build_object('found', to_jsonb(found), 'done', true, 'miss', null); end if;
  end loop;
  return jsonb_build_object('found', to_jsonb(found), 'done', false, 'miss', null);
end $$;
revoke all on function public.dose_lw_walk(jsonb, jsonb) from public, anon, authenticated;

create or replace function public.dose_lastword_state(c jsonb, play public.dose_plays) returns jsonb
language plpgsql stable set search_path = '' as $$
declare g jsonb := coalesce(play.guesses, '[]'); out jsonb := '[]'; l jsonb; r jsonb; k int := 0;
begin
  for l in select x from jsonb_array_elements(c->'lists') x loop
    r := public.dose_lw_walk(l, g->k);
    out := out || jsonb_build_object('q', l->>'q', 'e', l->>'e', 'total', jsonb_array_length(l->'a'),
      'found', (select coalesce(jsonb_agg(l->'a'->(f::int)->0 order by o), '[]') from jsonb_array_elements_text(r->'found') with ordinality y(f, o)),
      'done', r->'done', 'miss', r->'miss',
      'all', case when (r->>'done')::boolean then (select jsonb_agg(a->0) from jsonb_array_elements(l->'a') a) end);
    k := k + 1;
  end loop;
  return jsonb_build_object('lists', out, 'result', play.result);
end $$;
revoke all on function public.dose_lastword_state(jsonb, public.dose_plays) from public, anon, authenticated;

create or replace function public.dose_lastword_start() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := public.dose_today(); c jsonb; play public.dose_plays;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select content into c from public.dose_puzzles where game = 'lastword' and day = today and status = 'live';
  if c is null then raise exception 'no puzzle today' using errcode = 'P0002'; end if;
  insert into public.dose_plays (user_id, game, day) values (uid, 'lastword', today) on conflict do nothing;
  select * into play from public.dose_plays where user_id = uid and game = 'lastword' and day = today;
  return public.dose_lastword_state(c, play);
end $$;

-- p_k: the list being played (lists go in order); p_guess: an answer, or '-' to stop this list
create or replace function public.dose_lastword_guess(p_k int, p_guess text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); today date := public.dose_today(); c jsonb; play public.dose_plays; g jsonb; n int; k int; cur int := -1;
  w text; r jsonb; pts int := 0; tot int := 0; res jsonb; ms int; better int; total int;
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

revoke all on function public.dose_lastword_start(), public.dose_lastword_guess(int, text) from public, anon;
grant execute on function public.dose_lastword_start(), public.dose_lastword_guess(int, text) to authenticated;
