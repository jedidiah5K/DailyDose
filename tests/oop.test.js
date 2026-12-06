import { test, expect } from 'vitest';
import { Screen } from '../src/core/Screen.js';
import { Game } from '../src/core/Game.js';
import { Store } from '../src/lib/store.js';

// Small stand-ins, so the core classes can be tested without a browser.
class Page extends Screen { constructor(log) { super(); this.log = log; } render() { this.log.push('render'); return () => this.log.push('cleanup'); } }
class Coin extends Game { constructor() { super({ key: 'coin', name: 'Coin', color: '#000', emoji: '🪙', blurb: '1 flip' }); } resultLine(r) { return r.heads ? 'heads' : 'tails'; } stamp(r) { return r.heads ? 'H' : 'T'; } }
class Dice extends Game { constructor() { super({ key: 'dice', name: 'Dice', color: '#fff', emoji: '🎲', blurb: '1 roll' }); } resultLine(r) { return `rolled ${r.n}`; } stamp(r) { return String(r.n); } }
class Lazy extends Game { constructor() { super({ key: 'lazy', name: 'Lazy', color: '#111', emoji: '💤', blurb: '' }); } }

test('abstraction: Screen and Game cannot be made directly', () => {
  expect(() => new Screen()).toThrow(/abstract/);
  expect(() => new Game({ key: 'x', name: 'X' })).toThrow(/abstract/);
});

test('abstraction: a game that skips resultLine or stamp fails loudly', () => {
  expect(() => new Lazy().resultLine({})).toThrow(/must implement resultLine/);
  expect(() => new Lazy().stamp({})).toThrow(/must implement stamp/);
});

test('inheritance: a Game is a Screen, and mount/unmount run render and its clean-up', () => {
  const log = [], p = new Page(log);
  expect(new Coin()).toBeInstanceOf(Screen);
  p.mount(null); p.mount(null); p.unmount();
  expect(log).toEqual(['render', 'cleanup', 'render', 'cleanup']);
});

test('encapsulation: game details are read-only and private fields stay hidden', () => {
  const c = new Coin();
  expect(c.name).toBe('Coin');
  expect(() => { 'use strict'; c.name = 'Hacked'; }).toThrow(TypeError);
  expect(c.name).toBe('Coin');
  expect(Object.keys(c)).toEqual([]);
  const s = new Store('test:oop');
  expect(s.state.results).toEqual({});
  expect(s.data).toBeUndefined();
});

test('polymorphism: the same call gives each game its own answer', () => {
  const games = [new Coin(), new Dice()], results = [{ heads: true }, { n: 6 }];
  expect(games.map((g, i) => g.shareLine(results[i]))).toEqual(['🪙 heads', '🎲 rolled 6']);
  expect(games.map((g, i) => g.stamp(results[i]))).toEqual(['H', '6']);
});

test('Store: finishing a game records it once, and the server copy wins on merge', () => {
  const s = new Store('test:oop2');
  s.finish('coin', { heads: true }, '2026-12-01');
  expect(s.resultFor('coin', '2026-12-01')).toEqual({ heads: true });
  expect(s.mergeResults([{ game: 'coin', day: '2026-12-01', result: { heads: false } }])).toBe(true);
  expect(s.resultFor('coin', '2026-12-01')).toEqual({ heads: false });
  expect(s.mergeResults([{ game: 'coin', day: '2026-12-01', result: { heads: false } }])).toBe(false);
});
