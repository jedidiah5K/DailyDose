// Abstraction: anything the router can show. Every screen is put up with mount() and taken down with
// unmount(); what it draws is up to each subclass, which must override render().
export class Screen {
  #cleanup = null;   // encapsulation: only the screen itself can see or call its clean-up

  constructor() {
    if (new.target === Screen) throw new TypeError('Screen is abstract: make a subclass');
  }

  // Template method: the router only ever calls mount(), the subclass fills in render().
  mount(root) {
    this.unmount();
    this.#cleanup = this.render(root) || null;
  }

  unmount() {
    this.#cleanup?.();
    this.#cleanup = null;
  }

  // Draws the screen into root. May return a function that undoes timers and listeners.
  render(root) {
    throw new Error(`${this.constructor.name} must implement render()`);
  }
}
