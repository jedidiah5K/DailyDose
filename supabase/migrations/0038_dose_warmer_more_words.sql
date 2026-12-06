-- Warmer takes 10x more words as guesses (Job, 2026-12-06: "increase my word list by 10x"): 5,181 -> 51,810.
-- The new words come from wordfreq's English list and were embedded on a laptop with the same model (Supabase/gte-small,
-- mean pooling, normalised; checked identical to the live vectors). They are marked core = false:
-- a guess's rank still counts only the original (core) words, so #20 / #100 / #500 feel the same as before,
-- and hints and the word count shown come from core words only. Safe to run twice.

alter table public.dose_warmer_words add column if not exists core boolean not null default true;

do $$
declare d text; e text;
begin
  d := pg_get_functiondef('public.dose_wm_rank(text, text)'::regprocedure);
  e := replace(d, 'where x.emb is not null and (x.emb', 'where x.emb is not null and x.core and (x.emb');
  if e = d and d not like '%x.core and (x.emb%' then raise exception 'dose_wm_rank: pattern not found'; end if;
  execute e;

  d := pg_get_functiondef('public.dose_warmer_guess(text)'::regprocedure);
  e := replace(d, 'where x.emb is not null and x.word <> secret', 'where x.emb is not null and x.core and x.word <> secret');
  if e = d and d not like '%x.core and x.word <> secret%' then raise exception 'dose_warmer_guess: pattern not found'; end if;
  execute e;

  d := pg_get_functiondef('public.dose_warmer_state(jsonb, public.dose_plays)'::regprocedure);
  e := replace(d, 'from public.dose_warmer_words where emb is not null)', 'from public.dose_warmer_words where emb is not null and core)');
  if e = d and d not like '%emb is not null and core)%' then raise exception 'dose_warmer_state: pattern not found'; end if;
  execute e;
end $$;

-- Ladder's dictionary (dose_words) grew the same night: 1,185 -> 1,710 four-letter words (content/words4.txt), real
-- words only (Webster's word list x English word frequency, names and slurs removed by hand). Loaded with an insert of
-- the new words; the file is the source of truth. Ladder pars were worked out with the old list, so a player can now
-- sometimes beat par.
