# Deslop report: Daily Dose (oop-final), 2026-12-05

## Why it looked AI-made (Job's notes, and what I found)
1. **Fake "playful" asymmetry.** Tickets tilted at random angles, the next one raised, mismatched sizes. Real things
   hang straight; the mess looked generated, not designed.
2. **Stock shapes.** The cup was a trapezoid and rectangles, the steam three sine squiggles, the shelf cups generic mug
   icons. Clip-art vocabulary.
3. **Mixed objects.** Paper cup up top, ceramic mugs on the shelf: two different things for the same idea.
4. **Default font.** Figtree (and before it Unbounded + a mono) says nothing about a café.
5. **Rainbow coding.** A different colour stripe per game on every ticket.
6. **Fake depth.** Gradient shading on a flat scene (Job: "I don't like the 3D").

## Fixed
- Tickets → **thermal receipts tucked under a steel ticket rail** (like a kitchen pass). Straight, the same width,
  torn zigzag bottoms, printed format: order no., dashed rules, game, line, then "Your turn" printed inverse,
  "Waiting", or a red stamp with your score. The one you're on hangs longer, as if being pulled out.
  `src/screens/hub.js`, `src/ui/home.css`.
- **Two fonts, each with a job:** Big Shoulders Display for signs (titles, buttons, stamps, the cup), Courier Prime for
  anything printed (receipts, rules, body text). `src/main.js`, `src/ui/espresso.css`, `src/ui/card.js`.
- **Cup:** kept the new shape (curved sleeve and base, rolled lid rim, name printed round the sleeve), flat colours,
  no shading. Steam is two soft blurred wisps that drift up. `src/ui/cup.js`.
- **Shelf:** the same paper cup, small (`miniCup`), sleeve turns the game's colour once played.
- Colour stripes removed from tickets.

## Still open (your call)
1. The share image (`src/ui/card.js`) still draws the older flat cup and tickets. Redraw it as receipts?
2. Game screens are still foam cards on brown. Put them on the bar scene, with the rules as a receipt?
3. The floating pill tab bar at the bottom is a template look. Make it a plain bar?
