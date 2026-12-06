// The takeaway cup, the one drawing used everywhere: home, game intros, results, and small on the shelf.
// Flat cel shading (Job, 2026-12-06): lit from the top left, so each part has one flat shadow strip down its right side,
// a darker tone of its own colour, never a gradient. Plain sleeve, no writing (Job: liked it best without the name). Steam is soft and blurred, like real steam. full = finished, so it steams.
let n = 0; // ids must be unique per cup (the steam blur filter)

export const cup = (_label, full = false) => {
  const id = 'cup' + (++n);
  return `<svg class="cup${full ? ' full' : ''}" viewBox="0 -10 200 260" aria-hidden="true">
  <defs>
    <filter id="${id}f" x="-50%" y="-20%" width="200%" height="140%"><feGaussianBlur stdDeviation="4"/></filter>
  </defs>
  <g class="steam" filter="url(#${id}f)">
    <path d="M96 56C86 42 110 32 98 16S104-2 98-10"/><path d="M110 58C120 46 100 36 112 22S106 6 112-4"/>
  </g>
  <ellipse class="cup-contact" cx="104" cy="233" rx="54" ry="4.5" fill="#1C110B" opacity=".45"/>
  <path d="M46 88L60 228Q100 237 140 228L154 88Z" fill="#F2E6D8"/>
  <path d="M124 88H154L140 228Q132 231 116 232Z" fill="#DCCAB4"/>
  <path d="M50 127H150L145 189H55Z" fill="#8A6040"/>
  <path d="M122 127H150L145 189H118Z" fill="#6E4A2F"/>
  <path d="M42 78H158A6 6 0 0 1 158 92H42A6 6 0 0 1 42 78Z" fill="#E3D3BF"/>
  <path d="M42 87H158A6 6 0 0 1 158 92H42A6 6 0 0 1 42 87Z" fill="#C9B49B"/>
  <path d="M52 78L57 64Q100 58 143 64L148 78Z" fill="#F2E6D8"/>
  <path d="M118 61Q134 62 143 64L148 78H122Z" fill="#DCCAB4"/>
  <ellipse cx="121" cy="63" rx="8" ry="2.2" fill="#3A2618" opacity=".7"/>
</svg>`;
};

// the same cup, tiny, for the shelf: one per game, coloured sleeve once that game is played
export const miniCup = (sleeve) => `<svg viewBox="40 56 120 182" aria-hidden="true">
  <path d="M46 88L60 228Q100 237 140 228L154 88Z" fill="#F2E6D8"/>
  <path d="M124 88H154L140 228Q132 231 116 232Z" fill="#DCCAB4"/>
  <path d="M50 127H150L145 189H55Z" fill="${sleeve}"/>
  <path d="M122 127H150L145 189H118Z" fill="#000" opacity=".2"/>
  <path d="M42 78H158A6 6 0 0 1 158 92H42A6 6 0 0 1 42 78Z" fill="#E3D3BF"/>
  <path d="M52 78L57 64Q100 58 143 64L148 78Z" fill="#F2E6D8"/>
</svg>`;
