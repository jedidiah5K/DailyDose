import { Screen } from '../core/Screen.js';
import { GAMES } from '../core/lineup.js';
import { countdown, puzzleNo } from '../lib/day.js';
import { state, save, streak } from '../lib/store.js';
import { playingToday, hasAccount, getMe, sb } from '../lib/cloud.js';
import { SOUNDS, buzz } from '../ui/feedback.js';
import { tabBar, burst, esc } from '../ui/shell.js';
import { shareDose } from '../ui/card.js';
import { cup, miniCup } from '../ui/cup.js';
import { mark } from '../ui/mark.js';
import { openAccount } from './account.js';
import { friendsNow } from './friends.js';

const SHOW_PLAYERS_FROM = 25;   // below this many players we keep quiet; "3 playing" reads like an empty room

// Home: the espresso bar. Your next game is written on a cup, today's five games hang on the order rail as
// tickets (stamped with your score once played), and one big button pulls the next shot.
export class Hub extends Screen {
  render(app) {
    let gone = false;
    const next = GAMES.find(g => g.isStarted) || GAMES.find(g => !g.isDone);
    const run = streak();
    const firstName = state.name ? esc(state.name.split(' ')[0]) : '';
    // the name on the cup: past 11 letters it's cut with an ellipsis, so it stays readable (deslop B13)
    const cupName = () => { const n = state.name ? state.name.split(' ')[0] : ''; return esc(n.length > 11 ? n.slice(0, 10) + '…' : n); };
    const hello = !next ? 'That’s your dose' : next.isStarted ? `Finish your ${esc(next.name)}` : `${esc(next.name)}’s up${firstName ? `, <em>${firstName}</em>` : ''}`;

    app.innerHTML = `<main class="screen hub bar-home has-tabs">
      <div class="bh-scene"><img class="bh-lamp" src="/art/lamp.webp" alt="" aria-hidden="true" width="512" height="768"><div class="bh-in">
      <header class="bh-top">
        <h1 class="bh-mark">${mark()}Daily Dose</h1>
        <div class="bh-right">
          <button class="bh-signup" id="signup" type="button" hidden>Sign up</button>
          ${run ? `<span class="bh-streak" title="Days in a row"><svg viewBox="0 0 14 14" aria-hidden="true"><ellipse cx="7" cy="7" rx="5" ry="6.5" transform="rotate(25 7 7)"/><path d="M5 2.5c2.5 2 1.5 6.5 4 9"/></svg>${run} day${run > 1 ? 's' : ''}</span>` : ''}
          <button class="bh-menu" id="menu" type="button" aria-label="About and settings" title="About and settings"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="19" cy="12" r="1.8"/></svg></button>
        </div>
      </header>
      <section class="bh-stage">
        <h2 class="bh-hello">${hello}</h2>
        <div class="bh-shelf" aria-hidden="true">${GAMES.map(g => miniCup(g.isDone ? g.color : '#8A6040')).join('')}</div>
        ${cup(next ? next.name : 'Daily Dose', !next, [cupName() || 'Guest', esc(next ? next.name : 'All done')])}
        <div class="bh-order">
          <p>${next ? esc(next.blurb) + '.' : `All five served. New games in <b data-cd>${countdown()}</b>`}</p>
          <button class="bh-pull" id="pull" type="button">${next ? (next.isStarted ? 'Keep going' : `Play ${esc(next.name)}`) : 'Share your dose'}</button>
        </div>
      </section>
      </div></div>
      <div class="bh-counter" aria-hidden="true"></div>
      <div class="bh-in bh-lower">
      <section class="bh-rail" aria-label="Today’s games">
        <ul class="bh-tickets">${GAMES.map(g => `<li style="--c:${g.color}"><a href="#${g.key}" class="tk${g.isDone ? ' done' : g === next ? ' next' : ''}">
          <b>${esc(g.name)}</b><span>${esc(g.blurb)}</span>
          <em>${g.isDone ? `Done · ${esc(g.stamp(g.result))}` : g === next ? 'Your turn' : 'Waiting'}</em>
        </a></li>`).join('')}</ul>
      </section>
      <p class="bh-friends" id="friends" hidden></p>
      <p class="bh-foot">Daily Dose #${puzzleNo()} · new games in <span data-cd>${countdown()}</span><span id="live"></span></p>
      </div>
      ${tabBar('today')}
    </main>`;
    const $ = q => app.querySelector(q);

    $('#pull').addEventListener('click', e => {
      SOUNDS.tap(); buzz();
      if (next) { location.hash = '#' + next.key; return; }
      const b = e.currentTarget; b.disabled = true;   // one share sheet per tap
      shareDose('story').then(r => { if (r === 'saved' && !gone) b.textContent = 'Card saved, text copied'; }).finally(() => { b.disabled = false; });
    });
    $('#menu').addEventListener('click', () => { SOUNDS.tap(); about(); });
    // the cup shows the game your pointer (or keyboard focus) is on, back to the next game when you leave the rail
    const onCup = $('.cup-game'), rail = $('.bh-tickets'), base = onCup.textContent;
    const point = e => { const t = e.target.closest('.tk'); onCup.textContent = t ? t.querySelector('b').textContent : base; };
    // a ticket tears off and flips you into its game; one tear at a time
    rail.addEventListener('click', e => {
      const t = e.target.closest('.tk'); if (!t || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault(); if (rail.classList.contains('busy')) return;
      rail.classList.add('busy'); t.parentElement.classList.add('tearing'); SOUNDS.rip(); buzz();
      const go = () => { location.hash = t.getAttribute('href'); };
      matchMedia('(prefers-reduced-motion: reduce)').matches ? go() : setTimeout(go, 480);
    });
    rail.addEventListener('pointerover', point); rail.addEventListener('focusin', point);
    rail.addEventListener('pointerleave', () => { onCup.textContent = base; }); rail.addEventListener('focusout', () => { onCup.textContent = base; });
    // guests: Sign up stays one tap away (Job, 2026-11-16: "easier to find the register")
    sb.auth.getSession().then(({ data }) => { const u = data.session?.user; if (gone || (u && !u.is_anonymous)) return;
      const b = $('#signup'); b.hidden = false; b.addEventListener('click', () => openAccount('new')); }).catch(() => {});

    // all five done: the one big moment, shown once per night
    if (!next && state.celebrated !== puzzleNo()) {
      state.celebrated = puzzleNo(); save();
      setTimeout(() => { if (!gone) { SOUNDS.fanfare(); burst('#E3A857'); } }, 350);
    }

    // friends: who's ahead of you tonight (only with an account and at least one friend)
    hasAccount().then(ok => ok && friendsNow()).then(list => {
      if (gone || !list?.length) return;
      const mine = GAMES.filter(g => g.isDone).length, lit = f => Object.keys(f.results).length;
      const top = [...list].sort((a, b) => lit(b) - lit(a)), lead = top[0];
      const el = $('#friends'); el.hidden = false;
      el.innerHTML = `${top.slice(0, 3).map(f => `<i>${esc((f.name || 'F')[0].toUpperCase())}</i>`).join('')}<span>${lit(lead) > mine
        ? `<b>${esc(lead.name || 'A friend')}</b> has played ${lit(lead)} of ${GAMES.length} today`
        : `You’re ahead of ${list.length === 1 ? esc(lead.name || 'your friend') : `all ${list.length} friends`} today`}</span>`;
    }).catch(() => {});

    playingToday().then(n => { if (!gone && n >= SHOW_PLAYERS_FROM) $('#live').textContent = ` · ${n.toLocaleString()} playing`; }).catch(() => {});
    // your name, refreshed quietly for the greeting and the share card
    hasAccount().then(ok => ok && getMe()).then(m => { if (!m || (m.name || null) === (state.name || null) || gone) return; state.name = m.name || null; save(); }).catch(() => {});

    // the menu: what this is, sound on/off, account, the small print
    function about() {
      const d = document.createElement('dialog'); d.className = 'howto';
      const sound = () => state.settings.sounds ? 'Sound: on' : 'Sound: off';
      d.innerHTML = `<div class="ht-in"><button class="ht-x" aria-label="Close" title="Close">✕</button>
        <h2 class="display">Five games a day</h2>
        <ol><li>Tap a receipt to play. Your score gets stamped on it.</li><li>New games every night at midnight, your time.</li>
        <li>${state.name ? `Playing as ${esc(state.name)}.` : 'Add a name on the You tab so friends can find you.'}</li></ol>
        <p class="ht-acct" id="acct" hidden><button type="button" class="link" data-acct="new">Sign up</button> or <button type="button" class="link" data-acct="in">log in</button> to keep your streaks on any phone</p>
        <button type="button" class="link center" id="snd" aria-pressed="${!state.settings.sounds}">${sound()}</button>
        <p class="ht-foot"><a href="/privacy.html">Privacy</a> · <a href="/terms.html">Terms</a></p>
        <button class="btn wide" data-go>Back to the bar</button></div>`;
      document.body.appendChild(d);
      sb.auth.getSession().then(({ data }) => { const u = data.session?.user; if (!u || u.is_anonymous) d.querySelector('#acct').hidden = false; }).catch(() => {});
      d.addEventListener('click', e => {
        const a = e.target.closest('[data-acct]'); if (a) { d.remove(); openAccount(a.dataset.acct); return; }
        const s = e.target.closest('#snd');
        if (s) { state.settings.sounds = !state.settings.sounds; save(); SOUNDS.tap(); s.textContent = sound(); s.setAttribute('aria-pressed', String(!state.settings.sounds)); return; }
        if (e.target === d || e.target.closest('.ht-x,[data-go]')) { SOUNDS.tap(); d.remove(); }
      });
      d.addEventListener('cancel', () => d.remove());
      d.showModal();
    }

    return () => { gone = true; };
  }
}
