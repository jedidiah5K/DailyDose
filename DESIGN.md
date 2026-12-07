---
version: alpha
name: Daily Dose back bar
description: A coffee bar at night. Green tile wall, a silver order rail with paper receipts taped to it, flat takeaway cups. Warm, plain, a little worn. Read this before writing or changing any screen.

colors:
  espresso: "#2B1B12"     # main text on paper, button text, dark screen background
  wood: "#1C110B"         # deepest brown, shadows under cards
  cream: "#F2E6D8"        # cup body, text on dark
  paper: "#FBF8F2"        # receipts
  gold: "#E3A857"         # the one main button, tape on friends receipts
  gold-edge: "#A8732F"    # hard shadow under the gold button
  wall: "#1D3730"         # green tile wall behind the counter (home only)
  grout: "#10221C"        # tile lines
  sleeve: "#8A6040"       # cup sleeve, counter top
  lid: "#E3D3BF"
  ink-2: "#5A3A22"        # secondary text on paper
  receipt-mute: "#8A7F74" # small labels on receipts ("Order 43")
  rule: "#CDBFAE"         # dashed lines on receipts
  game-colours:           # tape on each game's receipt, one per game
    lastword: "#FFC93C"
    imposter: "#C2334F"
    blend: "#FF8A5B"
    hilo: "#1F9A5D"
    warmer: "#3D6FD9"

typography:
  family: "Fredoka, system-ui, sans-serif"   # the ONLY family. Weights 400, 600, 700.
  display: { size: "clamp(2.6rem, 12vw, 3.2rem)", weight: 800, lineHeight: 1.0 }
  title:   { size: 1.7rem, weight: 800 }
  ticket-name: { size: .9rem, weight: 700, lineHeight: 1.1 }
  body:    { size: 1rem, weight: 500 }
  label:   { size: .68rem, weight: 500, colour: receipt-mute }

shape:
  receipt: "square corners, torn zigzag bottom (CSS mask, --z: .25-.3rem), no rounded corners, no tilt"
  tape: "flat strip in the game colour (friends: gold), centred on the top edge, ~1.9-2.4rem wide"
  rail: "silver bar, light/mid/dark stripes (#E8ECEF / #B9C0C6 / #8E979E), rounded ends"
  button: "pill (999px), gold fill, espresso text, 4px hard shadow in gold-edge; pressed = moves down 3px"
  input: "3px espresso border, 12px radius, #FFF8EA fill"
  cup: "flat takeaway cup, src/ui/cup.js. Two flat tones (lit left, shaded right strip), a small contact shadow, no writing on the sleeve, soft blurred steam only when finished"
---

# Daily Dose back bar

## The idea
You're standing at a coffee bar at night. Behind the counter: a green tile wall, a lamp, a shelf of small cups (one per game, its sleeve turns the game's colour once played). Under the counter: the order rail, with today's games hanging as paper receipts. Every screen should feel like part of that bar.

## Rules from Job (do not break)
- **One font family everywhere: Fredoka** (round and friendly). Mixed fonts read as AI, and slab serifs like Bitter read as NYT Games/Wordle (Job, 2026-12-06).
- **Flat colours, one light.** The lamp is the only light: a soft warm pool on the wall under it. Objects are lit from the top left and shaded with one hard-edged darker strip (cel shading), never smooth 3D gradients. The silver rail keeps its rounded look (Job wants it). Things that sit on something cast a small contact shadow: the cup on the counter, shelf cups, receipts under the rail.
- **The cup is plain.** No game name, no curved text. Two tones only. One cup drawing for home, intros, results, shelf and share image.
- **Receipts, not cards.** Sections are paper receipts (square, torn bottom, taped on top). Not rounded cards, corkboards, loyalty cards or sticky notes, and nothing tilted.
- **Receipts stay small.** Name, one short line, a status. No icons stuffed in.
- **One main button per screen**, the gold pill. Everything else is a quiet text link.
- **Keep the green wall.** Job tried other bar colours and kept green.

## Do
- Line things up on a grid. Even spacing, same heights in a row.
- Use the game colour only on the tape and the shelf cup sleeve.
- Keep copy short and plain ("5 rounds", "Your turn", "Waiting").
- Cap wide screens: content sections max ~34rem, home receipts in one row on desktop, 3 on the top rail and 2 centred below on any screen held upright (Job, 2026-12-07).
- Something wrong (bad word, wrong password, bad friend code): the box shakes (`.nope`), the phone buzzes, and the field at fault turns red until edited. Use `nope(box, field)` from `src/ui/feedback.js`. Password boxes have an eye button to show or hide.
- Respect reduced motion; animations ~140-200 ms, ease-out.

## Don't
- Fake messiness (random tilts, scattered pins, wobbly borders).
- Stock shapes (sine-wave steam, emoji as decoration, generic mugs).
- Purple/blue gradients, glow, glassmorphism, big blurry glow shadows (keep shadows short and close to the object).
- A second display font, a typewriter font, a pixel font.
- Two equally loud buttons.

## Where it lives
`src/ui/espresso.css` (colours, buttons, game screens, You/Friends), `src/ui/home.css` (back bar, shelf, rail, receipts), `src/ui/cup.js` (the cup), `src/ui/card.js` (share image).

## Prompt for an agent
"Build this screen in the Daily Dose back-bar style from DESIGN.md: green tile wall with a lamp glow, a wooden counter above the main button, content on paper receipts with a torn bottom and a strip of tape, Fredoka only, one gold pill button, flat colours, nothing tilted."

## Game screens (Job, 2026-12-06, draft A in design/screens.html)
The same back bar as home: green tile wall, lamp glow at the top, the card is a receipt hanging from the silver rail with the game's tape over it,
and the gold button sits on the brown floor below the wooden counter. All paint lives at the end of `src/ui/espresso.css`.
