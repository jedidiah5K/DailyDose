-- Both (Job, 2026-12-06): replaces Imposter on home. Five two-condition prompts ("Has wings AND isn't a bird").
-- Type one answer that fits both; three tries a prompt, '-' passes. Answers are matched like Blend's
-- (dose_blend_norm: plurals, aliases, spacing, small typos). Rarer answers score more, by their share of the
-- prompt's weights: 10% or more = 1 point, 3% or more = 2, under 3% = 3. Score out of 15.
-- The answer lists stay on the server; a finished prompt shows the top three and one rare answer. Safe to run twice.

alter table public.dose_plays drop constraint if exists dose_plays_game_check;
alter table public.dose_plays add constraint dose_plays_game_check check (game = any (array['vault','rewire','hunch','drop','meld','last','tangle','cipher','ladder','link','anagram','bluff','zoom','echo','blend','rush','shot','hilo','emoji','imposter','lastword','warmer','both']));

-- replays one prompt's tries: the answer it landed on (or null), misses, and whether it's over
create or replace function public.dose_both_walk(p jsonb, t jsonb) returns jsonb
language plpgsql immutable set search_path = '' as $$
declare w text; m text; miss int := 0;
begin
  for w in select x from jsonb_array_elements_text(coalesce(t, '[]')) x loop
    if w = '-' then return jsonb_build_object('got', null, 'misses', miss, 'done', true); end if;
    m := public.dose_blend_norm(p, w);
    if m is not null then return jsonb_build_object('got', m, 'misses', miss, 'done', true); end if;
    miss := miss + 1;
    if miss >= 3 then return jsonb_build_object('got', null, 'misses', miss, 'done', true); end if;
  end loop;
  return jsonb_build_object('got', null, 'misses', miss, 'done', false);
end $$;
revoke all on function public.dose_both_walk(jsonb, jsonb) from public, anon, authenticated;

create or replace function public.dose_both_pts(p jsonb, got text) returns int
language sql immutable set search_path = '' as $$
  select case when got is null then 0
    else (select case when s >= .10 then 1 when s >= .03 then 2 else 3 end
          from (select (p->'answers'->>got)::numeric / sum(v::numeric) s from jsonb_each_text(p->'answers') e(k, v)) x) end
$$;
revoke all on function public.dose_both_pts(jsonb, text) from public, anon, authenticated;

create or replace function public.dose_both_state(c jsonb, play public.dose_plays) returns jsonb
language plpgsql stable set search_path = '' as $$
declare g jsonb := coalesce(play.guesses, '[]'); out jsonb := '[]'; p jsonb; r jsonb; k int := 0; fin boolean;
begin
  for p in select x from jsonb_array_elements(c->'prompts') x loop
    r := public.dose_both_walk(p, g->k); fin := (r->>'done')::boolean;
    out := out || jsonb_build_object('q', p->>'q', 'misses', r->'misses', 'done', fin, 'got', r->'got',
      'pts', public.dose_both_pts(p, r->>'got'),
      'top', case when fin then (select jsonb_agg(k2 order by v desc, k2) from (select k2, v::numeric v from jsonb_each_text(p->'answers') e(k2, v) order by v::numeric desc, k2 limit 3) t) end,
      'rare', case when fin then (select k2 from jsonb_each_text(p->'answers') e(k2, v) where k2 is distinct from r->>'got' order by v::numeric, md5(k2) limit 1) end);
    k := k + 1;
  end loop;
  return jsonb_build_object('prompts', out, 'result', play.result);
end $$;
revoke all on function public.dose_both_state(jsonb, public.dose_plays) from public, anon, authenticated;

create or replace function public.dose_both_start() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := public.dose_today(); c jsonb; play public.dose_plays;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select content into c from public.dose_puzzles where game = 'both' and day = today and status = 'live';
  if c is null then raise exception 'no puzzle today' using errcode = 'P0002'; end if;
  insert into public.dose_plays (user_id, game, day) values (uid, 'both', today) on conflict do nothing;
  select * into play from public.dose_plays where user_id = uid and game = 'both' and day = today;
  return public.dose_both_state(c, play);
end $$;

-- p_k: the prompt being played (they go in order); p_guess: an answer, or '-' to pass
create or replace function public.dose_both_guess(p_k int, p_guess text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); today date := public.dose_today(); c jsonb; play public.dose_plays; g jsonb; n int; k int; cur int := -1;
  w text; r jsonb; pts int := 0; got int := 0; res jsonb; ms int; better int; total int;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select content into c from public.dose_puzzles where game = 'both' and day = today and status = 'live';
  select * into play from public.dose_plays where user_id = uid and game = 'both' and day = today for update;
  if c is null or play.user_id is null then raise exception 'start first' using errcode = 'P0002'; end if;
  if play.finished_at is not null then return public.dose_both_state(c, play); end if;
  n := jsonb_array_length(c->'prompts'); g := coalesce(play.guesses, '[]');
  while jsonb_array_length(g) < n loop g := g || '[[]]'::jsonb; end loop;
  for k in 0..n - 1 loop
    if not (public.dose_both_walk(c->'prompts'->k, g->k)->>'done')::boolean then cur := k; exit; end if;
  end loop;
  if p_k is distinct from cur then raise exception 'wrong prompt' using errcode = '22023'; end if;
  w := case when trim(coalesce(p_guess, '')) = '-' then '-' else left(trim(coalesce(p_guess, '')), 30) end;
  if w <> '-' and public.dose_clean(w) = '' then raise exception 'type an answer' using errcode = '22023'; end if;
  g := jsonb_set(g, array[cur::text], (g->cur) || to_jsonb(w));

  if cur = n - 1 and (public.dose_both_walk(c->'prompts'->cur, g->cur)->>'done')::boolean then
    for k in 0..n - 1 loop
      r := public.dose_both_walk(c->'prompts'->k, g->k);
      if r->>'got' is not null then got := got + 1; pts := pts + public.dose_both_pts(c->'prompts'->k, r->>'got'); end if;
    end loop;
    ms := floor(extract(epoch from now() - play.started_at) * 1000);
    select count(*) filter (where (result->>'score')::int < pts or ((result->>'score')::int = pts and (result->>'ms')::int > ms)), count(*)
      into better, total from public.dose_plays where game = 'both' and day = today and finished_at is not null;
    res := jsonb_build_object('score', pts, 'solved', got, 'ms', ms,
      'pts', (select jsonb_agg(public.dose_both_pts(p, public.dose_both_walk(p, g->(i - 1)::int)->>'got')) from jsonb_array_elements(c->'prompts') with ordinality x(p, i)),
      'beat', case when total > 0 then round(100.0 * better / total) end, 'players', total + 1);
  end if;
  update public.dose_plays set guesses = g, result = res, finished_at = case when res is not null then now() end, won = case when res is not null then got > 0 end
    where user_id = uid and game = 'both' and day = today;
  select * into play from public.dose_plays where user_id = uid and game = 'both' and day = today;
  return public.dose_both_state(c, play);
end $$;

revoke all on function public.dose_both_start(), public.dose_both_guess(int, text) from public, anon;
grant execute on function public.dose_both_start(), public.dose_both_guess(int, text) to authenticated;
