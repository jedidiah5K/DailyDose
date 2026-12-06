// The one font for all text (Job, 2026-12-06: "more font options", then "change all the font to the same font"). Picked on
// the You screen and kept on this phone; ?font=fraunces in the address tries one without saving. All free fonts (SIL Open Font License), served from our own site, not Google.
import '@fontsource/instrument-serif/400.css';
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/young-serif/400.css';

export const FONTS = [
  ['young', 'Young Serif', "'Young Serif', Georgia, serif"],
  ['instrument', 'Instrument Serif', "'Instrument Serif', Georgia, serif"],
  ['fraunces', 'Fraunces', "'Fraunces', Georgia, serif"],
  ['dmserif', 'DM Serif Display', "'DM Serif Display', Georgia, serif"],
  ['fredoka', 'Fredoka', "'Fredoka', system-ui, sans-serif"],
];
const tryOut = new URLSearchParams(location.search).get('font');
export const fontNow = () => { if (tryOut) return tryOut; try { return localStorage.getItem('dose:font2') || 'young'; } catch { return 'young'; } };
// keep = the player picked it; on start-up nothing is saved, so changing the default reaches everyone
// ('dose:font2': the first version saved the default on every visit and pinned phones to it)
export function setFont(k, keep = false) {
  const f = FONTS.find(x => x[0] === k) || FONTS[0];
  for (const v of ['--serif', '--read']) document.documentElement.style.setProperty(v, f[2]);
  if (tryOut || !keep) return;
  try { localStorage.setItem('dose:font2', f[0]); } catch {}
}
