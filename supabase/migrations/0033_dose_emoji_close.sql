-- Secret Menu (key 'emoji'): a wrong guess that is nearly right says "So close!" (Job, 2026-11-22: near-miss
-- feedback, same rule as The Shot's dose_shot_near). Only a yes/no leaves the server, never the answer. Safe to run twice.
create or replace function public.dose_emoji_state(c jsonb, play public.dose_plays) returns jsonb
language plpgsql stable set search_path = '' as $$
declare g jsonb := coalesce(play.guesses, '[]'); n int := jsonb_array_length(c->'puzzles'); out jsonb := '[]'; k int; t jsonb; ok boolean; fin boolean; shown int;
begin
  for k in 0..n - 1 loop
    t := coalesce(g->k, '[]');
    ok := jsonb_array_length(t) > 0 and t->>-1 <> '+' and public.dose_emoji_ok(t->>-1, c->'puzzles'->k);
    fin := ok or jsonb_array_length(t) >= 5;
    shown := case when fin then 6 else 2 + jsonb_array_length(t) end;
    out := out || jsonb_build_object('cat', c->'puzzles'->k->>'cat',
      'e', (select jsonb_agg(x order by i) from jsonb_array_elements(c->'puzzles'->k->'e') with ordinality e(x, i) where i <= shown),
      'done', fin, 'solved', ok, 'used', case when ok then jsonb_array_length(t) + 1 end,
      'close', not fin and jsonb_array_length(t) > 0 and t->>-1 <> '+' and exists (select 1 from jsonb_array_elements_text(c->'puzzles'->k->'a') a
                 where public.dose_shot_near(public.dose_clean(a), public.dose_clean(t->>-1))),
      'answer', case when fin then c->'puzzles'->k->'a'->>0 end);
  end loop;
  return jsonb_build_object('puzzles', out, 'result', play.result);
end $$;
revoke all on function public.dose_emoji_state(jsonb, public.dose_plays) from public, anon, authenticated;
