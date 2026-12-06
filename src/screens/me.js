import { FONTS, fontNow, setFont } from '../lib/font.js';
import { Screen } from '../core/Screen.js';
import { tabBar } from '../ui/shell.js';
// You: your name, your account, nights in a row, badges, and how you're doing at each game.
// Results come from the server (so every phone you sign in on agrees), and from this phone while offline.
import { state, streak, mergeResults, save } from '../lib/store.js';
import { shownBadges, earned, bestStreak, badgeArt } from '../lib/badges.js';
import { LINEUP } from '../ui/card.js';
import { clock } from '../lib/day.js';
import { sb, getMe, hasAccount, myResults } from '../lib/cloud.js';
import { openAccount } from './account.js';
import { nameForm } from './friends.js';
import { SOUNDS } from '../ui/feedback.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const nums = xs => xs.filter(v => typeof v === 'number');
const avg = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
const count = (rs, test) => rs.filter(test).length;

// Three numbers per game: your best, your usual, and one thing worth bragging about.
const STATS = {
  rewire: rs => { const t = nums(rs.map(r => r.ms)); return [['best', clock(Math.min(...t))], ['average', clock(avg(t))], ['at par', count(rs, r => r.stars === 3)]]; },
  hunch: rs => { const p = nums(rs.map(r => r.points)); return p.length ? [['best', Math.max(...p)], ['average', Math.round(avg(p))], ['all 5 in band', count(rs, r => r.hits === 5)]] : [['average error', `${Math.round(avg(nums(rs.map(r => r.err))))}%`]]; },
  tangle: rs => { const t = nums(rs.map(r => r.ms)); return [['best', clock(Math.min(...t))], ['average', clock(avg(t))], ['under 30s', count(rs, r => r.ms < 30000)]]; },
  link: rs => { const p = rs.map(r => r.score); return [['best', `${Math.max(...p)}/15`], ['average', (avg(p)).toFixed(1)], ['perfect', count(rs, r => r.score === 15)]]; },
  shot: rs => { const ok = rs.filter(r => r.ok); return [['got it', `${ok.length} of ${rs.length}`], ['fastest', ok.length ? `${(Math.min(...ok.map(r => r.ms)) / 1000).toFixed(1)}s` : '—']]; },
  rush: rs => { const p = rs.map(r => r.points); return [['best', Math.max(...p)], ['average', Math.round(avg(p))], ['rare', rs.reduce((n, r) => n + r.rare, 0)]]; },
  lastword: rs => { const p = rs.map(r => r.score); return [['best', Math.max(...p)], ['average', avg(p).toFixed(1)], ['every last one', count(rs, r => r.score === r.of)]]; },
  warmer: rs => { const ok = rs.filter(r => r.solved); return [['found it', `${ok.length} of ${rs.length}`], ['fewest guesses', ok.length ? Math.min(...ok.map(r => r.guesses)) : '—'], ['10 or fewer', count(ok, r => r.guesses <= 10)]]; },
  emoji: rs => { const p = rs.map(r => r.score); return [['best', `${Math.max(...p)}/25`], ['average', avg(p).toFixed(1)], ['all five', count(rs, r => r.solved === 5)]]; },
  both: rs => { const p = rs.map(r => r.score); return [['best', `${Math.max(...p)}/15`], ['average', avg(p).toFixed(1)], ['rare picks', rs.reduce((n, r) => n + (r.pts || []).filter(x => x === 3).length, 0)]]; },
  imposter: rs => { const p = rs.map(r => r.score); return [['best', `${Math.max(...p)}/5`], ['average', avg(p).toFixed(1)], ['perfect', count(rs, r => r.score === 5)]]; },
  hilo: rs => { const b = rs.map(r => r.banked); return [['best', Math.max(...b).toLocaleString()], ['busts', count(rs, r => r.bust)], ['cleared', count(rs, r => r.cleared)]]; },
  blend: rs => { const p = rs.map(r => r.score); return [['best', Math.max(...p)], ['average', Math.round(avg(p))], ['rare finds', rs.reduce((n, r) => n + (r.gems || []).filter(Boolean).length, 0)]]; },
  ladder: rs => { const won = rs.filter(r => r.solved); return [['finished', `${Math.round(100 * won.length / rs.length)}%`], ['on par', count(won, r => r.steps === r.par)], ['average', won.length ? `${(avg(won.map(r => r.steps))).toFixed(1)} steps` : '—']]; },
};

export class YouScreen extends Screen {
  render(app) {
  let gone = false, who = { name: null, friends: null };

  app.innerHTML = `<main class="screen game you has-tabs">
    <div class="paper-sheet">
    <section class="you-head">
      <h1 class="display" id="who">You</h1>
      <button class="link-quiet" id="rename" type="button">Add your name</button>
      <div id="namebox" hidden></div>
      <p class="muted" id="acct"></p>
    </section>
    <ul class="you-big" id="big"></ul>
    <a class="you-friends" href="#friends"><span>Friends</span><span class="mono" id="fcount"></span><span aria-hidden="true">›</span></a>
    <section class="you-sec"><p class="eyebrow" id="bcount">Badges</p><ul class="badges" id="badges"></ul></section>
    <section class="you-sec"><p class="eyebrow">Your games</p><ol class="you-stats" id="stats"></ol></section>
    <section class="you-font"><p class="eyebrow">Headline font</p><div class="you-fonts" role="radiogroup" aria-label="Headline font">${FONTS.map(([k, n, css]) => `<button type="button" role="radio" aria-checked="${k === fontNow()}" data-font="${k}" style="font-family:${css.replace(/"/g, '&quot;')}">${n}</button>`).join('')}</div></section>
    </div>
    ${tabBar('me')}
  </main>`;
  const $ = s => app.querySelector(s);

  function draw() {
    const res = state.results, got = earned(res);
    const total = LINEUP.reduce((n, g) => n + Object.keys(res[g.k] || {}).length, 0);   // today's lineup only (not the retired Vault)
    $('#big').innerHTML = [['Nights in a row', streak()], ['Best run', bestStreak(res)], ['Games played', total]]
      .map(([l, v]) => `<li><b class="display">${v}</b><span>${l}</span></li>`).join('');
    $('#bcount').textContent = `Badges · ${shownBadges(got).filter(b => got.has(b.id)).length} of ${shownBadges(got).length}`;
    $('#badges').innerHTML = shownBadges(got).map(b => `<li class="${got.has(b.id) ? 'got' : ''}" title="${b.how}">${badgeArt(b, got.has(b.id))}
      <span class="b-name">${b.name}</span><span class="b-how">${got.has(b.id) ? 'Earned' : b.how}</span></li>`).join('');
    $('#stats').innerHTML = LINEUP.map(g => {
      const rs = Object.values(res[g.k] || {});
      return `<li class="ys${rs.length ? '' : ' off'}" style="--c:${g.color}">
        <p class="ys-top"><span class="ys-name display">${g.name}</span><span class="mono">${rs.length ? `${rs.length} played` : 'Not played yet'}</span></p>
        ${rs.length ? `<dl>${STATS[g.k](rs).map(([l, v]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>` : ''}</li>`;
    }).join('');
    $('#who').textContent = who.name || 'You';
    $('#rename').textContent = who.name ? 'Change name' : 'Add your name';
    $('#fcount').textContent = who.friends == null ? '' : String(who.friends);
  }

  async function account() {
    const u = (await sb.auth.getSession()).data.session?.user;
    if (gone) return;
    $('#acct').innerHTML = u && !u.is_anonymous
      ? `Signed in as ${esc(u.email)} · <button class="link" id="acc" type="button">Account</button>`
      : `<span>Playing as a guest, saved on this phone only.</span>
         <span class="acct-cta"><button class="btn" id="acc" type="button">Sign up</button><button class="link" id="acc-in" type="button">Log in</button></span>`;
    $('#acc').addEventListener('click', () => openAccount('new'));
    $('#acc-in')?.addEventListener('click', () => openAccount('in'));
  }

  $('.you-fonts').addEventListener('click', e => {
    const b = e.target.closest('[data-font]'); if (!b) return;
    setFont(b.dataset.font);
    app.querySelectorAll('.you-fonts button').forEach(x => x.setAttribute('aria-checked', x === b));
  });

  $('#rename').addEventListener('click', () => {
    SOUNDS.tap();
    const box = $('#namebox'); box.hidden = false; $('#rename').hidden = true;
    nameForm(box, who.name || '', name => { who.name = name; box.hidden = true; $('#rename').hidden = false; draw(); }).nm.focus();
  });

  draw(); account();
  // Fill in from the server: games played on other phones, your name and friends. Never makes a guest
  // account just to look.
  hasAccount().then(async ok => {
    if (!ok) return;
    const [m, rows] = await Promise.all([getMe(), myResults()]);
    if (gone) return;
    who = m;
    if (m && (m.name || null) !== (state.name || null)) { state.name = m.name || null; save(); }
    if (mergeResults(rows)) { state.badges = [...new Set([...(state.badges || []), ...earned(state.results)])]; save(); }
    draw();
  }).catch(() => {});

  return () => { gone = true; };
}
}
