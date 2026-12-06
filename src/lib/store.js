// Local-first state, saved on the phone. Finished games also live on the server and are merged back in
// (mergeResults), so a signed-in player sees the same history on every phone.
import { dayKey, prevKey, LAUNCH } from './day.js';

const blank = () => ({ settings: { sounds: true, haptics: true }, results: {}, progress: {} });
const same = (a, b) => JSON.stringify(Object.entries(a || {}).sort()) === JSON.stringify(Object.entries(b || {}).sort());

// Encapsulation: the storage key and the saving are private; the rest of the app goes through methods.
export class Store {
  #key; #data;

  constructor(key) {
    this.#key = key;
    try { this.#data = { ...blank(), ...JSON.parse(localStorage.getItem(key)) }; } catch (e) { this.#data = blank(); }
    // The Day 1 restart (2026-12-06) wiped the server's plays: once per phone, drop games saved before it and the badges they earned.
    const d = this.#data;
    if (d.since !== LAUNCH) {
      for (const g of Object.values(d.results)) for (const k of Object.keys(g)) if (k < LAUNCH) delete g[k];
      for (const [k, p] of Object.entries(d.progress)) if (!(p?.day >= LAUNCH)) delete d.progress[k];
      delete d.badges; d.since = LAUNCH; this.save();
    }
  }

  // The live state object (settings, results, progress). Change it, then call save().
  get state() { return this.#data; }
  save() { try { localStorage.setItem(this.#key, JSON.stringify(this.#data)); } catch (e) {} }

  // results[game][day] = finished result; progress[game] = today's board (kept after finishing, to show it again).
  resultFor(game, day = dayKey()) { return this.#data.results[game]?.[day]; }
  finish(game, result, day = dayKey()) {
    (this.#data.results[game] ||= {})[day] = result;
    this.save();
    globalThis.dispatchEvent?.(new Event('dose:finish'));   // badges listen for this
  }

  // The server's copy of a finished game is the official one. Returns whether anything changed.
  mergeResults(rows) {
    let changed = false;
    for (const { game, day, result } of rows) {
      const mine = (this.#data.results[game] ||= {});
      if (result && !same(mine[day], result)) { mine[day] = result; changed = true; }
    }
    if (changed) this.save();
    return changed;
  }
  // Signing in or out switches whose games these are: start clean and let the server fill them back in.
  forgetGames() { const d = this.#data; d.results = {}; d.progress = {}; delete d.badges; this.save(); }

  // Days in a row with at least one game done. Today not played yet doesn't break it.
  streak(game, frozen) {
    const r = this.#data.results;
    const played = d => game ? !!r[game]?.[d] : Object.values(r).some(x => x[d]);
    return countStreak(played, dayKey(), frozen);
  }
  // Has this week's free freeze already been used to save the current streak?
  freezeUsedThisWeek() { const f = new Set(); this.streak(undefined, f); return f.has(weekOf(dayKey())); }
}

// One free freeze a week (Monday to Sunday): a single missed day is skipped over automatically,
// as long as you played the day before it. Two misses in a row still end the streak. Never sold.
const weekOf = key => {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(y, m - 1, d), dow = (t.getDay() + 6) % 7;
  return dayKey(+new Date(y, m - 1, d - dow));
};
export function countStreak(played, today, frozen = new Set()) {
  let d = today, n = 0;
  if (!played(d)) d = prevKey(d);
  for (;;) {
    if (played(d)) { n++; d = prevKey(d); continue; }
    const wk = weekOf(d);
    if (n > 0 && !frozen.has(wk) && played(prevKey(d))) { frozen.add(wk); d = prevKey(d); continue; }
    return n;
  }
}

// The one store for the app. The named exports below keep the older screens' imports working.
export const store = new Store('dose:v1');
export const state = store.state;
export const save = () => store.save();
export const resultFor = (game, day) => store.resultFor(game, day);
export const finish = (game, result, day) => store.finish(game, result, day);
export const mergeResults = rows => store.mergeResults(rows);
export const forgetGames = () => store.forgetGames();
export const streak = (game, frozen) => store.streak(game, frozen);
export const freezeUsedThisWeek = () => store.freezeUsedThisWeek();
