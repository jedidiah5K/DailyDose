import { test, expect } from 'vitest';
import { earned, bestStreak } from '../src/lib/badges.js';

const nights = (list, r = {}) => Object.fromEntries(list.map(d => [d, r]));

test('badges come from results: firsts, full nights and game feats', () => {
  expect(earned({}).size).toBe(0);
  const day = '2026-10-26';
  const all = {
    rewire: { [day]: { ms: 50000, stars: 3 } }, hunch: { [day]: { points: 200, hits: 5 } },
    tangle: { [day]: { ms: 25000 } },
    ladder: { [day]: { solved: true, steps: 6, par: 5 } }, shot: { [day]: { ok: true, ms: 4000 } }, rush: { [day]: { points: 20, found: 12, rare: 1 } }, hilo: { [day]: { banked: 80, rights: 3 } }, link: { [day]: { score: 15, solved: 5 } }, blend: { [day]: { score: 300, gems: [false, true, false, false, false] } },
    emoji: { [day]: { score: 20, solved: 5 } }, imposter: { [day]: { score: 4 } }, both: { [day]: { score: 10, pts: [1, 3, 3, 3, 0] } },
    lastword: { [day]: { score: 18, of: 20 } }, warmer: { [day]: { solved: true, guesses: 9 } },
  };
  const got = earned(all);
  for (const id of ['first', 'full', 'par', 'quick', 'bullseye', 'nimble', 'linked', 'decoder', 'mindreader', 'offmenu']) expect(got.has(id)).toBe(true);
  for (const id of ['week', 'shortest', 'regular', 'rarefinds', 'unfooled', 'lastone']) expect(got.has(id)).toBe(false);
  // benched games still count toward games played: ten nights each of five old games earn Regular
  const ten = nights(Array.from({ length: 10 }, (_, i) => `2026-09-${String(i + 10)}`));
  expect(earned({ shot: ten, link: ten, rush: ten, ladder: ten, hunch: ten }).has('regular')).toBe(true);
  expect(earned({ blend: { [day]: { score: 400, gems: [false, true, false, true, false] } } }).has('rarefinds')).toBe(true);
});

test('streak badges use the best run ever, freezes included', () => {
  // 7 nights in a row in October, broken since: still earned
  const run = ['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04', '2026-10-05', '2026-10-06', '2026-10-07'];
  expect(bestStreak({ tangle: nights(run) })).toBe(7);
  expect(earned({ tangle: nights(run) }).has('week')).toBe(true);
  // one missed night in a week is frozen, like on the home screen
  expect(bestStreak({ tangle: nights(['2026-10-20', '2026-10-21', '2026-10-23', '2026-10-24']) })).toBe(4);
});
