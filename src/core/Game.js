import { Screen } from './Screen.js';
import { store } from '../lib/store.js';
import { dayKey } from '../lib/day.js';

// Abstraction + inheritance: what every daily game has in common. A game is a Screen (it can be shown),
// plus a name, a colour and today's state. Each game subclass brings its own board (render) and its own
// way of describing a result (resultLine).
export class Game extends Screen {
  #key; #name; #color; #emoji; #blurb;   // encapsulation: fixed at birth, read through getters only

  constructor({ key, name, color, emoji, blurb }) {
    super();
    if (new.target === Game) throw new TypeError('Game is abstract: make a subclass');
    this.#key = key; this.#name = name; this.#color = color; this.#emoji = emoji; this.#blurb = blurb;
  }

  get key() { return this.#key; }
  get name() { return this.#name; }
  get color() { return this.#color; }
  get blurb() { return this.#blurb; }

  // Today's finished result, or undefined.
  get result() { return store.resultFor(this.#key); }
  get isDone() { return !!this.result; }
  // Started today but not finished: home says "Your turn" and offers to pick it back up.
  get isStarted() { return !this.isDone && store.state.progress[this.#key]?.day === dayKey(); }

  // One line about a result for sharing, e.g. "380/500 🟩🟨🟧". Every game words it differently (polymorphism).
  resultLine(result) {
    throw new Error(`${this.constructor.name} must implement resultLine()`);
  }

  // The few characters stamped on its ticket at home, e.g. "3.2s". Also different for every game.
  stamp(result) {
    throw new Error(`${this.constructor.name} must implement stamp()`);
  }

  // The line this game adds to the share text.
  shareLine(result) { return `${this.#emoji} ${this.resultLine(result)}`; }
}
