// The takeaway cup, the one drawing used everywhere: home, game intros, results, and small on the shelf.
// Flat cel shading (Job, 2026-12-06): lit from the top left, so each part has one flat shadow strip down its right side,
// a darker tone of its own colour, never a gradient. Traced from Job's picture, design/art/cup-reference.png. Game screens keep a plain sleeve; home writes your name on it (Job, 2026-12-06). Steam is soft and blurred, like real steam. full = finished, so it steams.
let n = 0; // ids must be unique per cup (the steam blur filter)

// note = [your name, game] written on the sleeve; only home passes it, game screens keep the plain sleeve.
// Both come in already escaped. Long words squeeze to fit the sleeve.
// the name shrinks to fit the sleeve (down to 17), the hub cuts anything longer
const nameSize = t => Math.max(17, Math.min(28, Math.floor(112 / (t.length * .58))));
const fit = (t, w, per) => t.length * per > w ? ` textLength="${w}" lengthAdjust="spacingAndGlyphs"` : '';
export const cup = (_label, full = false, note = null) => {
  const id = 'cup' + (++n);
  const words = note ? `<g class="cup-note"><text x="101" y="130" font-size="${nameSize(note[0])}">${note[0]}</text>
    <text class="cup-game" x="100" y="158" font-size="17"${fit(note[1], 104, 9)}>${note[1]}</text></g>` : '';
  return `<svg class="cup${full ? ' full' : ''}" viewBox="0 -10 204 260" aria-hidden="true">
  <defs>
    <filter id="${id}f" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
    <filter id="${id}s" x="-20%" y="-10%" width="150%" height="130%"><feDropShadow dx="7" dy="3" stdDeviation="5" flood-color="#000" flood-opacity=".38"/></filter>
  </defs>
  <g class="steam" filter="url(#${id}f)">
    <path d="M96 56C86 42 110 32 98 16S104-2 98-10"/><path d="M110 58C120 46 100 36 112 22S106 6 112-4"/>
  </g>
  <g transform="translate(0 -10)" filter="url(#${id}s)">   <!-- soft shadow behind the right side, from Job's picture -->
  <ellipse class="cup-contact" cx="104" cy="243" rx="76" ry="4.5" fill="#402313" opacity=".85"/>
  <path d="M41 3H160Q164 3 165 8L168 27H32L36 8Q37 3 41 3Z" fill="#F1E3D0"/>
  <path d="M41 3H88L86 27H32L36 8Q37 3 41 3Z" fill="#F7ECDB"/>
  <path d="M144 3H160Q164 3 165 8L168 27H146Z" fill="#D1B89F"/>
  <rect x="29" y="44" width="142" height="7" fill="#C2AB91"/>
  <rect x="146" y="44" width="25" height="7" fill="#9D826C"/>
  <rect x="18" y="26" width="164" height="20" rx="6" fill="#F0E1CD"/>
  <path d="M24 26H84V46H24A6 6 0 0 1 18 40V32A6 6 0 0 1 24 26Z" fill="#F8EDDD"/>
  <path d="M153 26H176A6 6 0 0 1 182 32V40A6 6 0 0 1 176 46H153Z" fill="#D4BCA3"/>
  <path d="M53 235Q101 239 149 235L147 242Q101 245 55 242Z" fill="#D6B88C"/>
  <path d="M29 50H171L151 236Q101 240 51 236Z" fill="#ECDBC5"/>
  <path d="M29 50H84L92 237Q70 238 51 236Z" fill="#F5E9D9"/>
  <path d="M149 50H171L151 236Q141 237 132 237Z" fill="#CDB49C"/>
  <path d="M33.7 90H166.7L157.7 174H43.7Z" fill="#7C5335"/>
  <path d="M33.7 90H85.7L89.3 174H43.7Z" fill="#8A5E3E"/>
  <path d="M145.4 90H166.7L157.7 174H137.7Z" fill="#623F27"/>
  ${words}
  </g>
</svg>`;
};

// the same cup, tiny, for the shelf: one per game, coloured sleeve once that game is played
export const miniCup = (sleeve) => `<svg viewBox="16 0 168 246" aria-hidden="true">
  <path d="M41 3H160Q164 3 165 8L168 27H32L36 8Q37 3 41 3Z" fill="#F1E3D0"/>
  <path d="M41 3H88L86 27H32L36 8Q37 3 41 3Z" fill="#F7ECDB"/>
  <path d="M144 3H160Q164 3 165 8L168 27H146Z" fill="#D1B89F"/>
  <rect x="29" y="44" width="142" height="7" fill="#C2AB91"/>
  <rect x="146" y="44" width="25" height="7" fill="#9D826C"/>
  <rect x="18" y="26" width="164" height="20" rx="6" fill="#F0E1CD"/>
  <path d="M24 26H84V46H24A6 6 0 0 1 18 40V32A6 6 0 0 1 24 26Z" fill="#F8EDDD"/>
  <path d="M153 26H176A6 6 0 0 1 182 32V40A6 6 0 0 1 176 46H153Z" fill="#D4BCA3"/>
  <path d="M53 235Q101 239 149 235L147 242Q101 245 55 242Z" fill="#D6B88C"/>
  <path d="M29 50H171L151 236Q101 240 51 236Z" fill="#ECDBC5"/>
  <path d="M29 50H84L92 237Q70 238 51 236Z" fill="#F5E9D9"/>
  <path d="M149 50H171L151 236Q141 237 132 237Z" fill="#CDB49C"/>
  <path d="M33.7 90H166.7L157.7 174H43.7Z" fill="${sleeve}"/>
  <path d="M33.7 90H85.7L89.3 174H43.7Z" fill="${sleeve}"/>
  <path d="M145.4 90H166.7L157.7 174H137.7Z" fill="#000" opacity=".22"/>
</svg>`;
