import { Game } from '../core/Game.js';
import { cup } from '../ui/cup.js';
import { example } from '../ui/examples.js';
import { dayKey, countdown } from '../lib/day.js';
import { shareDose, resultButtons } from '../ui/card.js';
import { state, save, finish, resultFor, streak } from '../lib/store.js';
import { warmerStart, warmerGuess } from '../lib/cloud.js';
import { SOUNDS, buzz } from '../ui/feedback.js';
import { friendsOn } from './friends.js';
import { gameHeader, wireHelp, burst, esc } from '../ui/shell.js';

// Warmer (Job, 2026-12-05): one secret word a day. Every guess gets a rank by meaning: #1 is the word,
// #2 its nearest neighbour, and so on through the whole word list. The server holds the word and the ranks.
// Bands match the server's share counts (dose_warmer_guess): hot <= 20, warm <= 100, cool <= 500.
const band = r => r === 1 ? 'hot' : r <= 20 ? 'hot' : r <= 100 ? 'warm' : r <= 500 ? 'cool' : 'cold';
const WORDS = { hot: 'Hot!', warm: 'Warm', cool: 'Cool', cold: 'Cold' };
// a new best guess: still cold reads as "but", anything warmer as good news
const closer = b => ({ hot: 'Hot! Your closest yet.', warm: 'Warm. Your closest yet.', cool: 'Cool, but your closest yet.', cold: 'Cold, but your closest yet.' })[b];
export const warmerLine = r => [r.solved ? `✅${r.guesses}` : '❌', r.hot && `🔥${r.hot}`, r.warm && `🌡️${r.warm}`, (r.cool + r.cold) && `🧊${r.cool + r.cold}`, r.hints && `💡${r.hints}`].filter(Boolean).join(' ');

export class Warmer extends Game {
  constructor() { super({ key: 'warmer', name: 'Warmer', color: '#3D6FD9', emoji: '🔥', blurb: '1 secret word' }); }
  resultLine(r) { return warmerLine(r); }
  stamp(r) { return r.solved ? `${r.guesses} guesses` : 'Gave up'; }

  render(app) {
  const day = dayKey();
  let s = null, busy = false, gone = false;

  app.innerHTML = `<main class="screen game warmer">
    ${gameHeader('warmer', 'Warmer', '<span class="eyebrow mono" id="left"></span>')}
    <div class="g-play"><section id="body" class="em-body">
      <div class="h-intro g-intro rise">
        <h2 class="display">Get <em>warmer</em></h2>
        ${example('warmer')}
        <p>There’s one secret word. Guess any word and see how close it is in meaning: #1 is the word itself. Follow the heat.</p>
      </div>
      <div class="h-bottom"><button class="btn wide" id="begin">Start</button></div>
    </section></div>
    <aside class="g-side"><p class="v-msg top" id="msg" role="status"></p><section id="bottom"></section></aside>
  </main>`;
  wireHelp(app, 'warmer');
  const $ = q => app.querySelector(q);
  let toastT = 0;
  const say = t => { const m = $('#msg'); m.textContent = t; m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop'); clearTimeout(toastT); if (t) toastT = setTimeout(() => { m.textContent = ''; }, 2800); };
  const shake = () => { const b = $('.em-card'); b?.classList.remove('nope'); void b?.offsetWidth; b?.classList.add('nope'); $('#w')?.select(); };
  const bar = r => r === 1 ? 100 : Math.max(3, Math.round(100 * (1 - Math.log(r) / Math.log(s.n || 5000))));
  const row = (g, cls = '') => `<li class="wm-${band(g.r)} ${cls}"><i style="width:${bar(g.r)}%"></i><span>${esc(g.w)}${g.h ? ' <small>hint</small>' : ''}</span><b>#${g.r}</b></li>`;

  // the last guess on top, then every guess from closest to coldest
  function draw(last) {
    const sorted = [...s.guesses].sort((a, b) => a.r - b.r);
    $('#left').textContent = s.guesses.length ? `${s.guesses.length} guess${s.guesses.length === 1 ? '' : 'es'}` : '';
    $('#body').innerHTML = `<div class="em-card">
      ${s.done ? `<p class="eyebrow">The word was</p><h2 class="display"><em>${esc(s.word)}</em></h2>` : `
      <form id="form" autocomplete="off"><input id="w" maxlength="20" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="go" aria-label="Your guess" placeholder="Type a word"></form>
      <div class="em-tools"><button class="hint-btn" id="hint" type="button">Hint</button><button class="hint-btn" id="quit" type="button">Give up</button></div>`}
      ${last ? `<ul class="wm-list">${row(last, 'last new')}</ul>` : ''}
      <ul class="wm-list">${sorted.map(g => row(g)).join('')}</ul>
    </div>
    ${s.done ? '' : '<div class="h-bottom"><button class="btn wide" id="go" type="button">Guess</button></div>'}`;
    if (s.done) return;
    const input = $('#w');
    setTimeout(() => input.focus(), 50);
    $('#form').addEventListener('submit', e => { e.preventDefault(); send(input.value); });
    $('#go').addEventListener('click', () => send(input.value));
    $('#hint').addEventListener('click', () => send('?'));
    $('#quit').addEventListener('click', () => { if (confirm('Give up and see the word?')) send('-'); });
  }

  async function send(w) {
    w = w.trim();
    if (busy || !w) return;
    const best = Math.min(...s.guesses.map(g => g.r), Infinity);
    busy = true;
    let r;
    try { r = await warmerGuess(w); }
    catch (e) {
      busy = false;
      if (/word list/.test(e.message)) { SOUNDS.tick(); shake(); return say(`“${w}” isn’t in my word list.`); }
      if (/hints/.test(e.message)) return say('No more hints. You’ve got this.');
      say(navigator.onLine ? 'Couldn’t check that. Try again.' : 'You’re offline. Guesses need a connection.'); buzz(15); return;
    }
    if (gone) return;
    busy = false;
    if (r.dup) { SOUNDS.tick(); say(`Already tried ${r.dup}.`); $('#w').value = ''; return; }
    s = r;
    const g = s.last;
    if (s.solved) {
      SOUNDS.chime(); buzz(30); burst('var(--c)');
      say(`It’s ${s.word}! ${s.guesses.length} guesses.`);
    } else if (s.done) { SOUNDS.drop(); say(`It was ${s.word}.`); }
    else if (g) {
      // a new best rings higher the closer it gets; anything else is a soft tick
      if (g.r < best) { SOUNDS.link(g.r <= 20 ? 8 : g.r <= 100 ? 5 : g.r <= 500 ? 3 : 1); buzz(g.r <= 20 ? 25 : 10); }
      else SOUNDS.tick();
      say(g.h ? `Hint: ${g.w} is #${g.r}.` : g.r < best && best !== Infinity ? closer(band(g.r)) : WORDS[band(g.r)]);
    }
    draw(s.done ? null : g);
    if (s.result) { finish('warmer', s.result, day); result(s.result, true); }
  }

  function result(r, fresh) {
    const beat = r.beat != null && r.players >= 10 ? `Better than ${r.beat}% of players today` : '';
    $('#bottom').innerHTML = `<div class="result ${fresh ? 'rise' : ''}">
      ${cup('Warmer', r.solved)}
      <p class="eyebrow">${r.solved ? 'Found it' : 'Not today'}</p>
      <h2 class="display">${r.solved ? `<em>${r.guesses}</em> guesses` : `<em>${esc(r.word)}</em>`}</h2>
      <p class="em-share">${[r.hot && `${r.hot} hot`, r.warm && `${r.warm} warm`, (r.cool + r.cold) && `${r.cool + r.cold} cold`, r.hints && `${r.hints} hint${r.hints > 1 ? 's' : ''}`].filter(Boolean).join(' · ')}</p>
      <p class="muted">${[beat, streak('warmer') > 1 ? `${streak('warmer')} days in a row` : ''].filter(Boolean).join(' · ')}</p>
      <div class="fr-on" id="fr-on"></div>
      ${resultButtons('warmer')}
      <p class="next-in">Tomorrow’s word in <b data-cd>${countdown()}</b></p>
      <a class="link center" href="#">Back to the counter</a>
    </div>`;
    if (fresh && r.solved && r.guesses <= 15) burst('var(--c)');
    const share = (fmt, only) => async () => { SOUNDS.tap(); if (await shareDose(fmt, only) === 'saved') say('Image saved and the text copied. Paste it anywhere.'); };
    $('#share').addEventListener('click', share('story', 'warmer'));
    $('#all').addEventListener('click', share('story'));
    friendsOn($('#fr-on'), 'warmer');
  }

  async function load() {
    $('#body').innerHTML = '<div class="h-skel"><i></i><i></i><i></i></div>';
    try { s = await warmerStart(); }
    catch (e) { $('#body').innerHTML = ''; say(/no puzzle/.test(e.message) ? 'Today’s word isn’t ready yet. Check back soon.' : 'Couldn’t reach the server. Check your connection and try again.'); return; }
    if (gone) return;
    state.progress.warmer = { day }; save();
    draw();
    if (s.result) { finish('warmer', s.result, day); result(s.result, false); }
  }

  $('#begin').addEventListener('click', () => { SOUNDS.tap(); buzz(); load(); });
  if (resultFor('warmer') || state.progress.warmer?.day === day) load();
  return () => { gone = true; };
}
}
