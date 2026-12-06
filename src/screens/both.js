import { Game } from '../core/Game.js';
import { cup } from '../ui/cup.js';
import { example } from '../ui/examples.js';
import { dayKey, countdown } from '../lib/day.js';
import { shareDose, resultButtons } from '../ui/card.js';
import { state, save, finish, resultFor, streak } from '../lib/store.js';
import { bothStart, bothGuess } from '../lib/cloud.js';
import { SOUNDS, buzz } from '../ui/feedback.js';
import { friendsOn } from './friends.js';
import { gameHeader, wireHelp, burst, esc } from '../ui/shell.js';

// Both (Job, 2026-12-06, in Imposter's place): five two-part prompts ("Has wings AND isn't a bird").
// Type one thing that fits both. Three tries a prompt; rarer answers score more (1-3 points, out of 15).
// The answer lists stay on the server; a finished prompt shows what most people said and one rare pick.
const MARK = ['❌', '✅', '🎯', '⭐'];
const PICK = ['', 'Popular pick', 'Good pick', 'Rare pick!'];
// share line: one mark per prompt, e.g. ✅🎯⭐❌✅ 9/15
export const bothLine = r => `${(r.pts || []).map(p => MARK[p] ?? '❌').join('')} ${r.score}/15`;

export class Both extends Game {
  constructor() { super({ key: 'both', name: 'Both', color: '#C2334F', emoji: '🤝', blurb: '5 prompts' }); }
  resultLine(r) { return bothLine(r); }
  stamp(r) { return `${r.score}/15`; }

  render(app) {
  const day = dayKey();
  let s = null, busy = false, gone = false;

  app.innerHTML = `<main class="screen game both">
    ${gameHeader('both', 'Both', '<span class="eyebrow mono" id="left"></span>')}
    <div class="g-play"><section id="body" class="em-body">
      <div class="h-intro g-intro rise">
        <h2 class="display">Fits <em>both</em></h2>
        ${example('both')}
        <p>Five prompts, like “has wings AND isn’t a bird”. Type one thing that fits both. The fewer people who’d say it, the more it scores.</p>
      </div>
      <div class="h-bottom"><button class="btn wide" id="begin">Start</button></div>
    </section></div>
    <aside class="g-side"><p class="v-msg top" id="msg" role="status"></p><section id="bottom"></section></aside>
  </main>`;
  wireHelp(app, 'both');
  const $ = q => app.querySelector(q);
  let toastT = 0;
  const say = t => { const m = $('#msg'); m.textContent = t; m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); clearTimeout(toastT); if (t) toastT = setTimeout(() => { m.textContent = ''; }, 2800); };
  const shake = () => { const b = $('.em-card'); b?.classList.remove('nope'); void b?.offsetWidth; b?.classList.add('nope'); };
  const cur = () => s.prompts.findIndex(p => !p.done);
  // "Has wings AND isn't a bird" -> both halves, the AND set apart
  const ask = q => q.split(' AND ').map(esc).join(' <b class="bo-and">and</b> ');
  const dots = i => `<div class="em-dots">${s.prompts.map((p, k) => `<i class="${p.done ? (p.got ? 'ok' : 'x') : k === i ? 'now' : ''}"></i>`).join('')}</div>`;

  function draw() {
    const i = cur();
    if (i < 0) { $('#left').textContent = ''; $('#body').innerHTML = ''; return; }
    const p = s.prompts[i], left = 3 - p.misses;
    $('#left').textContent = `${i + 1}/${s.prompts.length}`;
    $('#body').innerHTML = `<div class="em-card">
      <p class="bo-q">${ask(p.q)}</p>
      <p class="eyebrow">${left} ${left === 1 ? 'try' : 'tries'} left</p>
      <form id="form" autocomplete="off"><input id="w" maxlength="30" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" aria-label="Your answer" placeholder="Something that fits both"></form>
      <div class="em-tools"><button class="hint-btn" id="pass" type="button">Pass</button></div>
    </div>
    ${dots(i)}
    <div class="h-bottom"><button class="btn wide" id="go" type="button">Enter</button></div>`;
    const input = $('#w');
    setTimeout(() => input.focus(), 50);
    $('#form').addEventListener('submit', e => { e.preventDefault(); send(input.value); });
    $('#go').addEventListener('click', () => send(input.value));
    $('#pass').addEventListener('click', () => send('-'));
  }

  // a finished prompt: your answer and its points, then what most people said and one rare one
  function reveal(p, i) {
    $('#body').innerHTML = `<div class="em-card">
      <p class="bo-q">${ask(p.q)}</p>
      ${p.got ? `<p class="lw-count"><b>${esc(p.got)}</b> +${p.pts}</p><p class="eyebrow">${PICK[p.pts]}</p>` : '<p class="lw-count">No points</p>'}
      <p class="muted">Most said: ${(p.top || []).map(esc).join(', ')}${p.rare ? `<br>A rare one: ${esc(p.rare)}` : ''}</p>
    </div>
    ${dots(i)}`;
  }

  async function send(w) {
    w = w.trim();
    if (busy || !w) return;
    const i = cur();
    busy = true;
    let r;
    try { r = await bothGuess(i, w); }
    catch (e) { busy = false; say(navigator.onLine ? 'Couldn’t check that. Try again.' : 'You’re offline. Answers need a connection.'); buzz(15); return; }
    if (gone) return;
    s = r;
    const p = s.prompts[i];
    if (!p.done) {
      busy = false;
      SOUNDS.miss(); buzz(10);
      say(`${w} doesn’t fit both. ${3 - p.misses} ${3 - p.misses === 1 ? 'try' : 'tries'} left.`);
      draw(); return shake();
    }
    if (p.got) { SOUNDS.link(2 + p.pts * 2); buzz(12 + p.pts * 6); if (p.pts === 3) burst('var(--c)'); say(`${PICK[p.pts]} +${p.pts}`); }
    else if (w === '-') { SOUNDS.tap(); say('Passed.'); }
    else { SOUNDS.miss(); buzz(10); shake(); say(`${w} doesn’t fit either. Out of tries.`); }
    reveal(p, i);
    // a beat on the answers before the next prompt, so the rare ones sink in
    setTimeout(() => {
      busy = false;
      if (gone) return;
      draw();
      if (s.result) { finish('both', s.result, day); result(s.result, true); }
    }, 2600);
  }

  function result(r, fresh) {
    const beat = r.beat != null && r.players >= 10 ? `Better than ${r.beat}% of players today` : '';
    $('#bottom').innerHTML = `<div class="result ${fresh ? 'rise' : ''}">
      ${cup('Both', r.score >= 8)}
      <p class="eyebrow">${r.score >= 12 ? 'Nobody thinks like you' : 'Points'}</p>
      <h2 class="display"><em>${r.score}</em> of 15</h2>
      <p class="em-share">${bothLine(r)}</p>
      ${s?.prompts ? `<p class="muted">${s.prompts.map(p => `${esc(p.q.replace(' AND ', ' and '))}: ${p.got ? esc(p.got) : '—'}`).join('<br>')}</p>` : ''}
      <p class="muted">${[beat, streak('both') > 1 ? `${streak('both')} days in a row` : ''].filter(Boolean).join(' · ')}</p>
      <div class="fr-on" id="fr-on"></div>
      ${resultButtons('both')}
      <p class="next-in">Tomorrow’s prompts in <b data-cd>${countdown()}</b></p>
      <a class="link center" href="#">Back to the counter</a>
    </div>`;
    if (fresh) { r.score >= 10 ? SOUNDS.chime() : SOUNDS.drop(); buzz(25); if (r.score >= 12) burst('var(--c)'); }
    const share = (fmt, only) => async () => { SOUNDS.tap(); if (await shareDose(fmt, only) === 'saved') say('Image saved and the text copied. Paste it anywhere.'); };
    $('#share').addEventListener('click', share('story', 'both'));
    $('#all').addEventListener('click', share('story'));
    friendsOn($('#fr-on'), 'both');
  }

  async function load() {
    $('#body').innerHTML = '<div class="h-skel"><i></i><i></i><i></i></div>';
    try { s = await bothStart(); }
    catch (e) { $('#body').innerHTML = ''; say(/no puzzle/.test(e.message) ? 'Today’s prompts aren’t ready yet. Check back soon.' : 'Couldn’t reach the server. Check your connection and try again.'); return; }
    if (gone) return;
    state.progress.both = { day }; save();
    draw();
    if (s.result) { finish('both', s.result, day); result(s.result, false); }
  }

  $('#begin').addEventListener('click', () => { SOUNDS.tap(); buzz(); load(); });
  if (resultFor('both') || state.progress.both?.day === day) load();
  return () => { gone = true; };
}
}
