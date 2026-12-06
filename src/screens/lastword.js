import { Game } from '../core/Game.js';
import { cup } from '../ui/cup.js';
import { example } from '../ui/examples.js';
import { dayKey, countdown } from '../lib/day.js';
import { shareDose, resultButtons } from '../ui/card.js';
import { state, save, finish, resultFor, streak } from '../lib/store.js';
import { lastwordStart, lastwordGuess } from '../lib/cloud.js';
import { SOUNDS, buzz } from '../ui/feedback.js';
import { friendsOn } from './friends.js';
import { gameHeader, wireHelp, burst, esc } from '../ui/shell.js';

// Last Word (Job, 2026-12-05): three closed lists a day ("The planets"). Keep naming them; one wrong answer
// ends that list, a repeat costs nothing. The server holds the lists until each one ends.
// share line: each list's emoji and how many you named, e.g. 🪐6/8 🌈7/7
export const lastwordLine = r => r.icons.map((e, k) => `${e}${r.got[k]}/${r.sizes[k]}`).join(' ');

export class LastWord extends Game {
  constructor() { super({ key: 'lastword', name: 'Last Word', color: '#FFC93C', emoji: '📝', blurb: '3 lists' }); }
  resultLine(r) { return lastwordLine(r); }
  stamp(r) { return `${r.score}/${r.of}`; }

  render(app) {
  const day = dayKey();
  let s = null, busy = false, gone = false;

  app.innerHTML = `<main class="screen game lastword">
    ${gameHeader('lastword', 'Last Word', '<span class="eyebrow mono" id="left"></span>')}
    <div class="g-play"><section id="body" class="em-body">
      <div class="h-intro g-intro rise">
        <h2 class="display">Name them <em>all</em></h2>
        ${example('lastword')}
        <p>Three lists tonight, like “the planets”. Keep naming them. One wrong answer ends the list, so think before you type.</p>
      </div>
      <div class="h-bottom"><button class="btn wide" id="begin">Start</button></div>
    </section></div>
    <aside class="g-side"><p class="v-msg top" id="msg" role="status"></p><section id="bottom"></section></aside>
  </main>`;
  wireHelp(app, 'lastword');
  const $ = q => app.querySelector(q);
  let toastT = 0;
  const say = t => { const m = $('#msg'); m.textContent = t; m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); clearTimeout(toastT); if (t) toastT = setTimeout(() => { m.textContent = ''; }, 2800); };
  const shake = () => { const b = $('.em-card'); b?.classList.remove('nope'); void b?.offsetWidth; b?.classList.add('nope'); };
  const cur = () => s.lists.findIndex(l => !l.done);

  // the list you're on: what you've named so far, then a blank square for each one still out there
  function draw(fresh = -1) {
    const i = cur();
    if (i < 0) { $('#left').textContent = ''; $('#body').innerHTML = ''; return; }
    const l = s.lists[i];
    $('#left').textContent = `${i + 1}/${s.lists.length}`;
    $('#body').innerHTML = `<div class="em-card">
      <p class="eyebrow">${esc(l.q)}</p>
      <p class="lw-count"><b>${l.found.length}</b> of ${l.total}</p>
      <form id="form" autocomplete="off"><ul class="lw-list" aria-label="Named so far">${l.found.map((n, k) => `<li class="${k === fresh ? 'new' : ''}">${esc(n)}</li>`).join('')}<li class="lw-slot"><input id="w" maxlength="40" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" aria-label="Your answer" placeholder="type…"></li>${'<li class="off"></li>'.repeat(l.total - l.found.length - 1)}</ul></form>
      <p class="lw-sugg" id="sugg" hidden></p>
      <button class="lw-out" id="out" type="button">I’m out of ideas, end this list</button>
    </div>
    <div class="em-dots">${s.lists.map((q, k) => `<i class="${q.done ? (q.found.length === q.total ? 'ok' : 'x') : k === i ? 'now' : ''}"></i>`).join('')}</div>
    <div class="h-bottom"><button class="btn wide" id="go" type="button">Enter</button></div>`;
    const input = $('#w');
    setTimeout(() => input.focus(), 50);
    $('#form').addEventListener('submit', e => { e.preventDefault(); send(input.value); });
    $('#go').addEventListener('click', () => send(input.value));
    $('#out').addEventListener('click', () => send('-'));
  }

  // a finished list shows the whole thing: yours in bold, the ones you missed faded
  function reveal(l) {
    $('#body').innerHTML = `<div class="em-card">
      <p class="eyebrow">${esc(l.q)}</p>
      <p class="lw-count"><b>${l.found.length}</b> of ${l.total}</p>
      <ul class="lw-list">${l.all.map(n => `<li class="${l.found.includes(n) ? '' : 'miss'}">${esc(n)}</li>`).join('')}</ul>
    </div>`;
  }

  async function send(w) {
    w = w.trim();
    if (busy || !w) return;
    const i = cur(), before = s.lists[i].found.length;
    busy = true;
    let r;
    try { r = await lastwordGuess(i, w); }
    catch (e) { busy = false; say(navigator.onLine ? 'Couldn’t check that. Try again.' : 'You’re offline. Answers need a connection.'); buzz(15); return; }
    if (gone) return;
    s = r;
    // nearly there: the server names it instead of ending the list (3 a day); Enter takes it
    if (r.nudge) {
      busy = false; SOUNDS.tick(); buzz(6);
      // one tap takes it; typing anything else just carries on
      const box = $('#sugg'), b = $('#w');
      box.innerHTML = `Did you mean <button type="button">${esc(r.nudge)}</button>?${r.nudges_left > 0 ? '' : ' <span>(last one today)</span>'}`;
      box.hidden = false; box.querySelector('button').onclick = () => { box.hidden = true; send(r.nudge); };
      b.value = ''; b.oninput = () => { box.hidden = true; b.oninput = null; }; b.focus();
      return;
    }
    if ($('#sugg')) $('#sugg').hidden = true;
    const l = s.lists[i], got = l.found.length > before;
    if (!l.done) {
      busy = false;
      // each new one rings a step higher, so a long run climbs the scale
      if (got) { SOUNDS.link(Math.min(l.found.length, 12)); buzz(12); say(''); return draw(l.found.length - 1); }
      SOUNDS.tick(); say('Already got that one.'); $('#w').value = ''; $('#w').focus(); return;
    }
    if (got) { SOUNDS.link(Math.min(l.found.length, 12)); }
    if (l.found.length === l.total) { SOUNDS.chime(); buzz(30); burst('var(--c)'); say(`All ${l.total}!`); }
    else if (l.miss) { SOUNDS.miss(); buzz(10); shake(); say(`Not ${l.miss}. That ends it: ${l.found.length} of ${l.total}.`); }
    else { SOUNDS.tap(); say(`${l.found.length} of ${l.total}.`); }
    reveal(l);
    // a beat on the full list before the next one, so the ones you missed sink in
    setTimeout(() => {
      busy = false;
      if (gone) return;
      draw();
      if (s.result) { finish('lastword', s.result, day); result(s.result, true); }
    }, 2600);
  }

  function result(r, fresh) {
    const beat = r.beat != null && r.players >= 10 ? `Better than ${r.beat}% of players today` : '';
    $('#bottom').innerHTML = `<div class="result ${fresh ? 'rise' : ''}">
      ${cup('Last Word', r.score * 2 >= r.of)}
      <p class="eyebrow">${r.score === r.of ? 'Every last one' : 'Named'}</p>
      <h2 class="display"><em>${r.score}</em> of ${r.of}</h2>
      <p class="em-share">${lastwordLine(r)}</p>
      ${s?.lists ? `<p class="muted">${s.lists.map(l => `${esc(l.q)}: ${l.all.filter(n => !l.found.includes(n)).map(esc).join(', ') || 'all named'}`).join('<br>')}</p>` : ''}
      <p class="muted">${[beat, streak('lastword') > 1 ? `${streak('lastword')} days in a row` : ''].filter(Boolean).join(' · ')}</p>
      <div class="fr-on" id="fr-on"></div>
      ${resultButtons('lastword')}
      <p class="next-in">Tomorrow’s lists in <b data-cd>${countdown()}</b></p>
      <a class="link center" href="#">Back to the counter</a>
    </div>`;
    if (fresh) { r.score * 4 >= r.of * 3 ? SOUNDS.chime() : SOUNDS.drop(); buzz(25); if (r.score === r.of) burst('var(--c)'); }
    const share = (fmt, only) => async () => { SOUNDS.tap(); if (await shareDose(fmt, only) === 'saved') say('Image saved and the text copied. Paste it anywhere.'); };
    $('#share').addEventListener('click', share('story', 'lastword'));
    $('#all').addEventListener('click', share('story'));
    friendsOn($('#fr-on'), 'lastword');
  }

  async function load() {
    $('#body').innerHTML = '<div class="h-skel"><i></i><i></i><i></i></div>';
    try { s = await lastwordStart(); }
    catch (e) { $('#body').innerHTML = ''; say(/no puzzle/.test(e.message) ? 'Today’s lists aren’t ready yet. Check back soon.' : 'Couldn’t reach the server. Check your connection and try again.'); return; }
    if (gone) return;
    state.progress.lastword = { day }; save();
    draw();
    if (s.result) { finish('lastword', s.result, day); result(s.result, false); }
  }

  $('#begin').addEventListener('click', () => { SOUNDS.tap(); buzz(); load(); });
  if (resultFor('lastword') || state.progress.lastword?.day === day) load();
  return () => { gone = true; };
}
}
