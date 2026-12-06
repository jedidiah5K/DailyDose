// The headline font (Job, 2026-12-06: "more font options to play around with"). Picked on the You screen and kept on this
// phone; text you read stays Fredoka. All free fonts (SIL Open Font License), served from our own site, not Google.
import '@fontsource/instrument-serif/400.css';
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/young-serif/400.css';

export const FONTS = [
  ['instrument', 'Instrument Serif', "'Instrument Serif', Georgia, serif"],
  ['fraunces', 'Fraunces', "'Fraunces', Georgia, serif"],
  ['dmserif', 'DM Serif Display', "'DM Serif Display', Georgia, serif"],
  ['young', 'Young Serif', "'Young Serif', Georgia, serif"],
  ['fredoka', 'Fredoka', "'Fredoka', system-ui, sans-serif"],
];
export const fontNow = () => { try { return localStorage.getItem('dose:font') || 'instrument'; } catch { return 'instrument'; } };
export function setFont(k) {
  const f = FONTS.find(x => x[0] === k) || FONTS[0];
  document.documentElement.style.setProperty('--serif', f[2]);
  try { localStorage.setItem('dose:font', f[0]); } catch {}
}
