// The share image (the café counter card) and the lineup it reads from.
// Spoiler-free: it shows how you did, never the answers.
import { puzzleNo } from '../lib/day.js';
import { resultFor, streak } from '../lib/store.js';
import { clock } from '../lib/day.js';
import { blendTiles } from '../screens/blend.js';
import { dropTiles } from '../screens/drop.js';
import { bothLine } from '../screens/both.js';
import { lastwordLine } from '../screens/lastword.js';
import { warmerLine } from '../screens/warmer.js';

// Finished games for today, as lines for the card and the text share. Add new games here.
// Benched 2026-12-06 (Job): Imposter (no multiple choice), replaced by Both.
// Benched 2026-11-21 (Job): Rush and Ladder left the lineup for Imposter and Emoji Decode; their screens and old results stay.
export const LINEUP = [
  { k: 'lastword', name: 'Last Word', color: '#3F7FC4', emoji: '📝',
    big: r => `${r.score} of ${r.of}`, small: r => lastwordLine(r) + (r.beat != null ? ` · beat ${r.beat}%` : '') },
  { k: 'both', name: 'Both', color: '#C2334F', emoji: '🤝',
    big: r => `${r.score} of 15`, small: r => bothLine(r) + (r.beat != null ? ` · beat ${r.beat}%` : '') },
  { k: 'blend', name: 'Blend', color: '#CF4F7D', emoji: '🥤',
    big: r => `${r.score} of 500`, small: r => blendTiles(r) + (r.beat != null ? ` · beat ${r.beat}%` : '') },
  { k: 'hilo', name: 'Drop', color: '#C99A1E', emoji: '💰',
    big: r => r.bust ? `Busted on call ${r.rights + 1}` : `Banked ${r.banked.toLocaleString()}`, small: r => dropTiles(r) },
  { k: 'warmer', name: 'Warmer', color: '#2C9A88', emoji: '🔥',
    big: r => r.solved ? `Got it in ${r.guesses}` : 'Gave up', small: r => warmerLine(r) + (r.beat != null ? ` · beat ${r.beat}%` : '') },
];
export const doneTonight = () => LINEUP.filter(g => resultFor(g.k)).map(g => ({ ...g, r: resultFor(g.k) }));

// The next game still to play tonight, going round the counter from this one; null once the dose is done.
export const nextUp = k => { const i = LINEUP.findIndex(g => g.k === k); return [...LINEUP.slice(i + 1), ...LINEUP.slice(0, i)].find(g => !resultFor(g.k)) || null; };

// Every result screen ends the same way: the next shot is the main button while games are left;
// once all five are done, sharing the whole dose is. (#share and #all are wired by each game.)
export function resultButtons(k) {
  const n = nextUp(k), name = LINEUP.find(g => g.k === k).name;
  return n ? `<a class="btn wide" href="#${n.k}">Next: ${n.name}</a>
      <button class="link-quiet" id="share">Share ${name}</button><button class="link-quiet" id="all" hidden></button>`
    : `<button class="btn wide" id="all">Share your dose</button>
      <button class="link-quiet" id="share">Share just ${name}</button>`;
}

const SITE = 'daily-dose-azure.vercel.app';   // the game's address, printed on the card even when made on a test copy
const TITLE = '"Fredoka", system-ui, sans-serif', READ = TITLE;
const TILT = [-2, 1.5, -1, 2, -1.5, 1];

// The share image: the espresso bar. Your night in big type, the cup, and today's five tickets with your
// scores stamped on them. only: a game key to share just that game (one big ticket); leave it out for the whole dose.
export async function drawCard(format = 'story', only) {
  const S = 3, W = 360 * S, H = 640 * S;   // drawn on a 360x640 grid, three times over
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const { GAMES } = await import('../core/lineup.js');   // loaded late: the games import this file
  const games = GAMES.filter(g => !only || g.key === only), done = games.filter(g => g.isDone);
  const all = !only && done.length === GAMES.length, run = streak();
  await Promise.all([`800 40px ${TITLE}`, `700 20px ${READ}`].map(f => document.fonts.load(f).catch(() => {})));
  const font = (w, px, fam) => { x.font = `${w} ${px * S}px ${fam}`; };
  const fit = (t, w, px, fam, max) => { font(w, px, fam); while (x.measureText(t).width > max * S && px > 9) font(w, --px, fam); };

  x.fillStyle = '#2B1B12'; x.fillRect(0, 0, W, H);
  // header: the name, the puzzle number and date
  x.textAlign = 'left'; x.fillStyle = '#F2E6D8'; font(800, 20, TITLE); x.fillText('Daily Dose', 26 * S, 58 * S);
  x.fillStyle = '#C9B39C'; font(700, 14, READ);
  x.fillText(`No. ${puzzleNo()}, ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, 26 * S, 80 * S);

  // the headline and the line under it
  const g0 = games[0];
  const [t1, t2] = only ? [g0.name, g0.isDone ? LINEUP.find(l => l.k === g0.key).big(g0.result) : '']
    : [all ? 'Full dose' : `${done.length} of ${GAMES.length} shots`, run > 1 ? `${run} days in a row` : all ? 'Every shot pulled' : `${GAMES.length - done.length} still brewing`];
  x.fillStyle = '#F2E6D8'; fit(t1, 800, 34, TITLE, 190); x.fillText(t1, 26 * S, 150 * S);
  x.fillStyle = '#E3A857'; fit(t2, 700, 17, READ, 190); x.fillText(t2, 26 * S, 178 * S);

  // the cup, with the game (or "Daily Dose") on the sleeve, same as the app
  x.save(); x.translate(222 * S, 96 * S); x.scale(.62 * S, .62 * S);
  const shape = (pts, fill) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = fill; x.fill(); };
  shape([[44, 84], [156, 84], [143, 228], [57, 228]], '#F2E6D8');
  shape([[134, 84], [156, 84], [143, 228], [125, 228]], '#DCCAB4');
  shape([[48.5, 128], [151.5, 128], [146.3, 186], [53.7, 186]], '#8A6040');
  shape([[36, 70], [164, 70], [164, 84], [36, 84]], '#E9DCCB');
  shape([[36, 80], [164, 80], [164, 86], [36, 86]], '#CDB89F');
  shape([[54, 70], [61, 56], [139, 56], [146, 70]], '#F2E6D8');
  x.restore();

  // the order rail and the tickets: 3 by 2 for the whole dose, one big ticket for a single game
  x.fillStyle = '#6B4A33'; x.beginPath(); x.roundRect(20 * S, 236 * S, 320 * S, 6 * S, 3 * S); x.fill();
  const cells = only ? [[90, 254, 180, 150]] : games.map((g, i) => [26 + (i % 3) * 106, 254 + Math.floor(i / 3) * 110, 96, 96]);
  games.forEach((g, i) => {
    const [tx, ty, tw, th] = cells[i].map(v => v * S), big = !!only;
    x.save(); x.translate(tx + tw / 2, ty + th / 2); x.rotate(TILT[i % 6] * Math.PI / 180); x.translate(-tw / 2, -th / 2);
    if (g.isDone) {   // a paper ticket with a torn top
      x.beginPath(); x.moveTo(0, 4 * S); for (let k = 1; k <= 12; k++) x.lineTo(tw * k / 12, (k % 2 ? 0 : 4) * S); x.lineTo(tw, th); x.lineTo(0, th); x.closePath();
      x.fillStyle = '#F2E6D8'; x.fill();
    } else { x.setLineDash([5 * S, 4 * S]); x.lineWidth = 2 * S; x.strokeStyle = '#5E4433'; x.strokeRect(0, 0, tw, th); x.setLineDash([]); }
    x.textAlign = 'left'; x.fillStyle = g.isDone ? '#2B1B12' : '#8F7864'; fit(g.name, 700, big ? 22 : 13, READ, big ? 150 : 80); x.fillText(g.name, 10 * S, (big ? 34 : 24) * S);
    if (g.isDone) {   // the red rubber stamp with the score
      const t = g.stamp(g.result); font(800, big ? 26 : 14, TITLE);
      const sw = x.measureText(t).width + 12 * S, sh = (big ? 40 : 24) * S;
      x.save(); x.translate(12 * S + sw / 2, th - sh / 2 - 12 * S); x.rotate(-10 * Math.PI / 180);
      x.strokeStyle = '#D6453A'; x.lineWidth = 2.5 * S; x.beginPath(); x.roundRect(-sw / 2, -sh / 2, sw, sh, 4 * S); x.stroke();
      x.fillStyle = '#D6453A'; x.textAlign = 'center'; x.fillText(t, 0, sh * .3); x.restore();
    }
    x.restore();
  });

  // the crema pill: where to play
  const pw = 236 * S, ph = 48 * S, py = 580 * S;
  x.fillStyle = '#A8732F'; x.beginPath(); x.roundRect(180 * S - pw / 2, py + 4 * S, pw, ph, ph / 2); x.fill();
  x.fillStyle = '#E3A857'; x.beginPath(); x.roundRect(180 * S - pw / 2, py, pw, ph, ph / 2); x.fill();
  x.fillStyle = '#2B1B12'; x.textAlign = 'center'; fit(SITE, 800, 14, READ, 200); x.fillText(SITE, 180 * S, py + 30 * S);
  return c;
}

export const shareText = only => [`DAILY DOSE #${puzzleNo()}`, ...doneTonight().filter(g => !only || g.k === only).map(g => `${g.emoji} ${g.name}: ${g.big(g.r)}`), location.origin].join('\n');

// Share the image (and text) through the phone's share sheet; where that's not possible, save the image and copy the text.
export async function shareDose(format = 'story', only) {
  const canvas = await drawCard(format, only);
  const blob = await new Promise(res => canvas.toBlob(res, 'image/png'));
  const file = new File([blob], `daily-dose-${puzzleNo()}-${format}.png`, { type: 'image/png' });
  const text = shareText(only);
  if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], text }); } catch (e) {} return 'shared'; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  try { await navigator.clipboard?.writeText(text); } catch (e) {}
  return 'saved';
}
