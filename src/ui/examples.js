// A worked example on each game's start card (Job, 2026-12-06: "I want an example of the game while explaining").
// Static and made up (no real answers leak); rows appear one by one, like someone playing.
const rows = items => items.map((h, i) => h.replace('<li', `<li style="--i:${i}"`)).join('');
const word = (w, prev) => [...w].map((ch, i) => `<b class="${prev && prev[i] !== ch ? 'n' : ''}">${ch}</b>`).join('');
const ladder = ['COLD', 'CORD', 'WORD', 'WARD', 'WARM'];

const EXAMPLES = {
  lastword: `<p class="ex-q">🪐 The planets <span>3 of 8</span></p>
    <ul class="ex-chips">${rows(['<li>Mars</li>', '<li>Venus</li>', '<li>Earth</li>', '<li class="x">Pluto</li>'])}</ul>
    <p class="ex-note">Pluto isn’t a planet, so that list ends at 3.</p>`,
  both: `<p class="ex-q">Has wings <b>and</b> isn’t a bird</p>
    <ul class="ex-pts">${rows(['<li><span>Bat</span><em>+1</em></li>', '<li><span>Butterfly</span><em>+2</em></li>', '<li><span>Pegasus</span><em>+3</em></li>'])}</ul>
    <p class="ex-note">Fewer people say Pegasus, so it scores more.</p>`,
  rush: `<p class="ex-q">A pizza topping <span>0:21</span></p>
    <ul class="ex-chips">${rows(['<li>Cheese</li>', '<li>Mushroom</li>', '<li>Pepperoni</li>', '<li class="r">Anchovy <b>+3</b></li>'])}</ul>
    <p class="ex-note">Every answer counts. Rare ones like anchovy score more.</p>`,
  ladder: `<ol class="ex-ladder">${rows(ladder.map((w, i) => `<li>${word(w, ladder[i - 1])}</li>`))}</ol>
    <p class="ex-note">COLD to WARM in 4 steps, one letter each time.</p>`,
  warmer: `<ul class="ex-heat">${rows([['ocean', 812, 18, 'cold'], ['sand', 64, 52, 'warm'], ['wave', 9, 84, 'hot'], ['beach', 1, 100, 'hit']]
      .map(([w, r, pct, b]) => `<li class="${b}"><span>${w}</span><i style="--w:${pct}%"></i><em>#${r}</em></li>`))}</ul>
    <p class="ex-note">Each guess gets a rank for how close it is. #1 is the secret word.</p>`,
};

export const example = k => `<div class="ex ex-${k}" aria-label="Example">${EXAMPLES[k]}</div>`;
