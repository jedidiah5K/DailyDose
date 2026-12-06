-- Warmer (Job, 2026-12-05): replaces Missing Link on home. One secret word a day. Every guess gets a rank:
-- how close its meaning is to the secret (#1 = the word itself). Ranks come from word fingerprints
-- (gte-small embeddings, 384 numbers each) stored in dose_warmer_words, filled once by the dose-warmer-embed
-- loader. The secret never leaves the server until you get it or give up. Safe to run twice.

create extension if not exists vector with schema extensions;
create table if not exists public.dose_warmer_words (word text primary key, emb extensions.vector(384));
alter table public.dose_warmer_words enable row level security;
revoke all on table public.dose_warmer_words from anon, authenticated;

-- typed text -> a word from the list (plurals folded: dogs -> dog, berries -> berry), or null
create or replace function public.dose_wm_word(typed text) returns text
language sql stable set search_path = '' as $$
  with t as (select regexp_replace(lower(coalesce(typed, '')), '[^a-z]', '', 'g') as w)
  select x.word from t, unnest(array[t.w, regexp_replace(t.w, 'ies$', 'y'), regexp_replace(t.w, 'es$', ''), regexp_replace(t.w, 's$', '')]) with ordinality v(c, o)
    join public.dose_warmer_words x on x.word = v.c and x.emb is not null
  order by o limit 1
$$;
revoke all on function public.dose_wm_word(text) from public, anon, authenticated;

-- how many words sit closer to the secret than this one, plus one (the secret is #1, its nearest neighbour #2)
create or replace function public.dose_wm_rank(secret text, w text) returns int
language sql stable set search_path = '' as $$
  with s as (select emb from public.dose_warmer_words where word = secret),
       g as (select x.emb operator(extensions.<=>) s.emb as d from public.dose_warmer_words x, s where x.word = w)
  select case when w = secret then 1 else 1 + (select count(*)::int from public.dose_warmer_words x, s, g
    where x.emb is not null and (x.emb operator(extensions.<=>) s.emb) < g.d) end
$$;
revoke all on function public.dose_wm_rank(text, text) from public, anon, authenticated;

-- guesses are stored as {w, r} (h = it was a hint); '-' means gave up
create or replace function public.dose_warmer_state(c jsonb, play public.dose_plays) returns jsonb
language sql stable set search_path = '' as $$
  with g as (select coalesce(play.guesses, '[]') as g),
       d as (select exists (select 1 from g, jsonb_array_elements(g.g) e where e->>'w' = c->>'word') as solved,
                    exists (select 1 from g, jsonb_array_elements(g.g) e where e = '"-"') as quit)
  select jsonb_build_object(
    'guesses', (select coalesce(jsonb_agg(e), '[]') from g, jsonb_array_elements(g.g) e where jsonb_typeof(e) = 'object'),
    'done', d.solved or d.quit, 'solved', d.solved,
    'word', case when d.solved or d.quit then c->>'word' end,
    'n', (select count(*) from public.dose_warmer_words where emb is not null),
    'result', play.result)
  from d
$$;
revoke all on function public.dose_warmer_state(jsonb, public.dose_plays) from public, anon, authenticated;

create or replace function public.dose_warmer_start() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); today date := public.dose_today(); c jsonb; play public.dose_plays;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select content into c from public.dose_puzzles where game = 'warmer' and day = today and status = 'live';
  if c is null then raise exception 'no puzzle today' using errcode = 'P0002'; end if;
  insert into public.dose_plays (user_id, game, day) values (uid, 'warmer', today) on conflict do nothing;
  select * into play from public.dose_plays where user_id = uid and game = 'warmer' and day = today;
  return public.dose_warmer_state(c, play);
end $$;

-- p_guess: a word, '?' for a hint (a word halfway between your best and #1), or '-' to give up
create or replace function public.dose_warmer_guess(p_guess text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); today date := public.dose_today(); c jsonb; play public.dose_plays; g jsonb; secret text;
  w text; r int; best int; hints int; n int; fin boolean := false; solved boolean := false; res jsonb; ms int; better int; total int;
begin
  if uid is null then raise exception 'not signed in' using errcode = '28000'; end if;
  select content into c from public.dose_puzzles where game = 'warmer' and day = today and status = 'live';
  select * into play from public.dose_plays where user_id = uid and game = 'warmer' and day = today for update;
  if c is null or play.user_id is null then raise exception 'start first' using errcode = 'P0002'; end if;
  if play.finished_at is not null then return public.dose_warmer_state(c, play); end if;
  secret := c->>'word'; g := coalesce(play.guesses, '[]');
  if jsonb_array_length(g) >= 300 then p_guess := '-'; end if;   -- a ceiling, so one play can't grow forever

  if trim(coalesce(p_guess, '')) = '-' then
    g := g || '"-"'::jsonb; fin := true;
  elsif trim(coalesce(p_guess, '')) = '?' then
    select count(*) filter (where (e->>'h')::boolean), coalesce(min((e->>'r')::int), 1000) into hints, best from jsonb_array_elements(g) e;
    if hints >= 5 then raise exception 'no more hints' using errcode = '22023'; end if;
    -- the guessed word nearest to rank best/2 that you haven't tried yet
    with s as (select emb from public.dose_warmer_words where word = secret),
         ranked as (select x.word, 1 + row_number() over (order by x.emb operator(extensions.<=>) s.emb) as rk
                    from public.dose_warmer_words x, s where x.emb is not null and x.word <> secret)
    select ranked.word, ranked.rk into w, r from ranked
      where ranked.rk <= greatest(2, best / 2) and not exists (select 1 from jsonb_array_elements(g) e where e->>'w' = ranked.word)
      order by ranked.rk desc limit 1;
    if w is null then raise exception 'no more hints' using errcode = '22023'; end if;
    g := g || jsonb_build_object('w', w, 'r', r, 'h', true);
  else
    w := public.dose_wm_word(p_guess);
    if w is null then raise exception 'not in my word list' using errcode = '22023'; end if;
    -- a word you already tried isn't counted again
    if exists (select 1 from jsonb_array_elements(g) e where e->>'w' = w) then
      return public.dose_warmer_state(c, play) || jsonb_build_object('dup', w);
    end if;
    r := public.dose_wm_rank(secret, w);
    g := g || jsonb_build_object('w', w, 'r', r);
    if w = secret then fin := true; solved := true; end if;
  end if;

  if fin then
    select count(*) filter (where jsonb_typeof(e) = 'object'), count(*) filter (where (e->>'h')::boolean) into n, hints from jsonb_array_elements(g) e;
    ms := floor(extract(epoch from now() - play.started_at) * 1000);
    -- fewer guesses wins; a solve always beats a give-up; ties go to the quicker player
    select count(*) filter (where solved and (not (result->>'solved')::boolean or (result->>'guesses')::int > n
             or ((result->>'guesses')::int = n and (result->>'ms')::int > ms))), count(*)
      into better, total from public.dose_plays where game = 'warmer' and day = today and finished_at is not null;
    -- how many guesses landed in each band (same bands as the screen: hot <= 20, warm <= 100, cool <= 500)
    res := jsonb_build_object('solved', solved, 'guesses', n, 'hints', hints, 'ms', ms, 'word', secret,
      'hot', (select count(*) from jsonb_array_elements(g) e where (e->>'r')::int between 2 and 20),
      'warm', (select count(*) from jsonb_array_elements(g) e where (e->>'r')::int between 21 and 100),
      'cool', (select count(*) from jsonb_array_elements(g) e where (e->>'r')::int between 101 and 500),
      'cold', (select count(*) from jsonb_array_elements(g) e where (e->>'r')::int > 500),
      'beat', case when total > 0 then round(100.0 * better / total) end, 'players', total + 1);
  end if;
  update public.dose_plays set guesses = g, result = res, finished_at = case when fin then now() end, won = case when fin then solved end
    where user_id = uid and game = 'warmer' and day = today;
  select * into play from public.dose_plays where user_id = uid and game = 'warmer' and day = today;
  return public.dose_warmer_state(c, play) || jsonb_build_object('last', g->-1);
end $$;

revoke all on function public.dose_warmer_start(), public.dose_warmer_guess(text) from public, anon;
grant execute on function public.dose_warmer_start(), public.dose_warmer_guess(text) to authenticated;
