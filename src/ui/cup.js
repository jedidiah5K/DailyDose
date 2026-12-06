// The takeaway cup, the one drawing used everywhere: home, game intros, results, and small on the shelf.
// Flat cel shading (Job, 2026-12-06): lit from the top left, so each part has one flat shadow strip down its right side,
// a darker tone of its own colour, never a gradient. Shapes and colours measured from the ChatGPT redesign Job liked. Plain sleeve, no writing (Job: liked it best without the name). Steam is soft and blurred, like real steam. full = finished, so it steams.
let n = 0; // ids must be unique per cup (the steam blur filter)

export const cup = (_label, full = false) => {
  const id = 'cup' + (++n);
  return `<svg class="cup${full ? ' full' : ''}" viewBox="0 -10 200 260" aria-hidden="true">
  <defs>
    <filter id="${id}f" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>
  <g class="steam" filter="url(#${id}f)" transform="translate(-12 0)">
    <path d="M96 56C86 42 110 32 98 16S104-2 98-10"/><path d="M110 58C120 46 100 36 112 22S106 6 112-4"/>
  </g>
  <ellipse class="cup-contact" cx="104" cy="233" rx="76" ry="4.5" fill="#402313" opacity=".85"/>
  <path d="M23 50H156L140 230Q91 234 42 230Z" fill="#EDDCC4"/>
  <path d="M23 50H80L86 230Q62 232 42 230Z" fill="#F5E9D7"/>
  <path d="M130 50H156L140 230Q130 231 120 231Z" fill="#CDB499"/>
  <path d="M26 88H154L147 171H35Z" fill="#7C5232"/>
  <path d="M26 88H76L74 171H35Z" fill="#8B5E3B"/>
  <path d="M133 88H154L147 171H126Z" fill="#603E24"/>
  <rect x="13" y="43" width="145" height="8" fill="#A08670"/>
  <rect x="11" y="27" width="157" height="17" rx="5" fill="#F4E7D5"/>
  <path d="M140 27H163A5 5 0 0 1 168 32V39A5 5 0 0 1 163 44H140Z" fill="#D3BCA1"/>
  <path d="M26 27L42 7Q46 4 54 4H126Q134 4 138 8L157 27Z" fill="#F4E7D5"/>
  <path d="M128 4Q134 4 138 8L157 27H134Z" fill="#D1BBA1"/>
</svg>`;
};

// the same cup, tiny, for the shelf: one per game, coloured sleeve once that game is played
export const miniCup = (sleeve) => `<svg viewBox="8 0 164 236" aria-hidden="true">
  <path d="M23 50H156L140 230Q91 234 42 230Z" fill="#EDDCC4"/>
  <path d="M23 50H80L86 230Q62 232 42 230Z" fill="#F5E9D7"/>
  <path d="M130 50H156L140 230Q130 231 120 231Z" fill="#CDB499"/>
  <path d="M26 88H154L147 171H35Z" fill="${sleeve}"/>
  <path d="M26 88H76L74 171H35Z" fill="${sleeve}"/>
  <path d="M133 88H154L147 171H126Z" fill="#000" opacity=".22"/>
  <rect x="13" y="43" width="145" height="8" fill="#A08670"/>
  <rect x="11" y="27" width="157" height="17" rx="5" fill="#F4E7D5"/>
  <path d="M140 27H163A5 5 0 0 1 168 32V39A5 5 0 0 1 163 44H140Z" fill="#D3BCA1"/>
  <path d="M26 27L42 7Q46 4 54 4H126Q134 4 138 8L157 27Z" fill="#F4E7D5"/>
  <path d="M128 4Q134 4 138 8L157 27H134Z" fill="#D1BBA1"/>
</svg>`;
