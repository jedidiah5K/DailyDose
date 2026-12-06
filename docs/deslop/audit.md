# Daily Dose deslop audit (Phase 1, nothing changed)

Branch `deslop/audit`, from `oop-final` at `9644840` (the live site plus the new sounds). Screenshots are in
`docs/deslop/before/`, file names below. Date: 2026-12-06.

## Before anything: design reference

Your brief asks for one calm, editorial reference from `~/.claude/design-references/`. My pick is **Wired**, used for
**discipline only, not looks**: a strict type scale (few sizes, big jumps between them), hairline rules instead of
boxes, almost no chrome, and labels used sparingly. Daily Dose already has its own look (green tile wall, paper
receipts, one gold button, Young Serif), and you've turned down the newspaper look and plain NYT copies before.
So Wired would only set the rules for spacing and type sizes. Colours and shapes stay ours.
The runner-up was Starbucks (café warmth), but it would pull the look toward a retail brand. **Needs your OK
before I use it.**

Also: the project's own `DESIGN.md` is out of date. It still says Fredoka is the only font and lists Imposter, Blend and
Hilo as games. Fixing it is item C1.

## What I could not capture, and why

| State | Why not | What I did instead |
|---|---|---|
| Dark mode | The app has one fixed dark-café theme and ignores the phone's light/dark setting. `08-home-dark-mode-setting-*` is identical to `01`. | Treated as one theme. Whether a light mode should exist is **your call** (I'd say no: the café at night is the look). |
| Win, loss, mid-game, already played | Making them means playing a real game, which writes plays to the live Supabase database. Your brief says don't touch Supabase. | Checked them in the dev browser on my existing test guest (Last Word half-played, Rush finished). No PNGs saved. |
| Leaderboard | There is no leaderboard screen. Rankings only show inside Friends. | Stress-tested Friends, You and the home cup instead. |
| Lighthouse starting numbers | Running it needs `npx lighthouse`, which downloads a package. | **Asking first.** I can run it before Phase 2 so there is a baseline. |
| Logged in | No test account password in the repo, and I don't type real passwords. | Guest only. |

The first-visit screenshots each made one new anonymous guest in Supabase (two in total). Nothing else was written.

## Scores per screen (0 to 10)

| Screen | Score | Why |
|---|---|---|
| Home | 7 | Strong, original scene. Let down by the main button wrapping onto 2 lines on phones, tiny receipt text, a label repeated on every receipt, a long name crushed on the cup, and the bottom receipt hidden behind the tab bar. |
| About pop-up | 5 | ✕ sits on top of the title on phones. Default blue links. "Sound: on" is a link pretending to be a switch. Numbered list for 3 loose facts. |
| Sign up / Log in sheet | 7 | Clean. Two controls do the same thing (the Log in tab and "I already have an account"). Field labels are small. |
| You | 6 | Sign up button has cream text on gold (hard to read, and different from every other gold button). Two links under 44px. On desktop the tab bar covers the badges. |
| Friends | 6 | Three dark buttons plus a gold one compete. Your name can be set here and on You (two places). The page title is outside the receipt, but You's is inside. On desktop the tab bar covers "Your name / Save". |
| Game intros (×5) | 8 | Good: a real worked example each, one Start. The Start button lands in a different spot per game (under the receipt, on the counter edge, or below the fold on Ladder at 1280×800). |
| How to play pop-ups (×5) | 6 | They repeat the intro card almost word for word. Rush and Both demos are ALL CAPS on a hard red block. Ladder's demo is a Wordle-style letter grid, while its intro uses the ladder drawing. The same footnote is on all five. |
| Playing (Last Word, Both, Warmer, Ladder, Rush) | 8 | Fixed this week: messages under the receipt, pressable side buttons, one gold button. Last Word's answer box is 33px tall. |
| Results | 7 | Clear hierarchy (gold Next, quiet Share). Rush shows "0 found" and "0 points" as two lines saying the same thing at zero. |

## Findings, ranked

(a) broken or blocks play · (b) looks or reads AI-made · (c) polish. Every row: where it is, what's wrong, the fix, and the screenshot.

### (a) Broken or blocks play

| # | Where | Problem | Fix | Shot |
|---|---|---|---|---|
| A1 | `src/styles.css:229`, `src/ui/espresso.css:22` (About pop-up) | On phones the ✕ close button sits on top of the title ("Five games a day"). | Give the pop-up title right padding the width of the ✕ (`padding-right: 2.8rem`) on every `.ht-in h2`. | `02-about-modal-375` |
| A2 | `src/styles.css:67` (tab bar) | The floating tab bar covers the last thing on the page: the 5th receipt on phone home, the badges on desktop You, and "Your name / Save" on desktop Friends. | Reserve the tab bar's real height below content on every tabbed screen at every width (one `--tabs-h` value used in both). | `01-home-first-visit-375`, `04-you-guest-1280`, `05-friends-empty-1280` |
| A3 | `src/ui/espresso.css:575-591` (counter band on game screens) | At 1280×800, Ladder's Start is below the fold. On Both and Warmer it straddles the counter edge. | Pin the main button area to the same spot on every game (just under the receipt, above the counter), and let the receipt scroll if it's tall. | `06-ladder-intro-1280`, `06-both-intro-1280` |

### (b) Looks or reads AI-made

| # | Where | Problem | Fix | Shot |
|---|---|---|---|---|
| B1 | `src/screens/hub.js:24,42` | Title "Finish your Last Word" and button "Finish Last Word" say the same thing, and the button wraps to 2 lines on phones. | Button says "Keep going". New day: keep the title "Last Word's up", and the button "Play Last Word" instead of "Pull the shot" (your brief asks for verbs). **Copy: your call on "Pull the shot".** | `01-home-first-visit-375` |
| B2 | `src/screens/hub.js:49`, `src/ui/home.css:85-88` | Every receipt starts with a tiny "Order 1" label (a label over every heading). Receipt text is 11-12px. | Drop "Order N" (the footer already says Daily Dose #1). Raise receipt text to 14px or more. | `01-home-first-visit-375` |
| B3 | `src/styles.css:234` + `src/screens/hub.js:116` | "Privacy · Terms" are default browser-blue links, the only blue in the app. | Ink colour, underline, same as other quiet links. | `02-about-modal-375` |
| B4 | `src/screens/hub.js:115` | "Sound: on" is a text link acting as a switch. | A real switch (`role="switch"`, `aria-checked`) labelled "Sound". | `02-about-modal-375` |
| B5 | `src/screens/hub.js:111-113` | Three loose facts as a numbered list 1, 2, 3. | Two plain sentences, no numbers. | `02-about-modal-375` |
| B6 | `src/screens/me.js:83`, `src/ui/espresso.css:377` | You's "Sign up" is cream text on gold. Every other gold button has dark text. | Use the standard gold button (espresso text). | `04-you-guest-375` |
| B7 | `src/ui/shell.js:32-79` (How to play) | Each pop-up repeats the intro card's rules, plus the same footnote on all five. | Keep the pop-up for mid-game help only: 3 short steps, no repeat of the intro example, drop the footnote (the home footer has the reset time). | `07-*-howto-375` |
| B8 | `src/ui/espresso.css:124,179` | Demo chips in ALL CAPS with wide letter-spacing (Rush, Both how-to) on a hard red block. | Normal case. Paper-coloured chips with the game's tape colour as a thin edge, like the intro examples. | `07-rush-howto-375`, `07-both-howto-375` |
| B9 | `src/ui/shell.js:43` (Ladder how-to demo) | Wordle-style letter grid. You asked for Ladder not to look like Wordle, and the intro already uses the ladder drawing. | Reuse the intro's ladder drawing in the pop-up. | `07-ladder-howto-375` |
| B10 | `src/styles.css:31` (`.eyebrow`) | Small uppercase spaced-out labels: "BADGES · 0 OF 9", "YOUR GAMES", "HOW TO PLAY", "YOUR FRIEND CODE", "ADD A FRIEND". | Keep two (friend code, badges count). The rest become normal-case bold section titles or go. | `04-you-guest-375`, `05-friends-empty-375` |
| B11 | `src/screens/friends.js:56-58` + `src/screens/me.js:45` | Your name can be set in two places, and Friends has 4 action buttons (Send, Add, Save, plus gold). | Name lives on You only. Friends keeps one gold action (Send your code) and one quiet one (Add). **Your call.** | `05-friends-empty-375` |
| B12 | `src/screens/account.js:25` | Sign up sheet has a Log in tab and also an "I already have an account" link. | Drop the link (the tabs do it). | `03-signup-sheet-375` |
| B13 | `src/ui/cup.js:8` | A 20-letter name is squeezed until it's unreadable on the cup. | Cap the squeeze. Past about 10 letters use a smaller font size, and past 14 cut it with an ellipsis. | (dev browser, name "Maximiliano-Josefina") |
| B14 | `DESIGN.md` | Out of date (Fredoka, benched games). | Rewrite to match the app as it is now. | n/a |

### (c) Polish

| # | Where | Problem | Fix |
|---|---|---|---|
| C1 | `src/styles.css` (693 lines) | About 180 lines style retired or benched games (Rewire, Tangle, The Shot, Emoji, Imposter, newspaper home). Some prefixes are shared with live games (`bl-` is used by Rush), so it needs care. | Delete only selectors with no match in the live screens, checked one by one. **Your call** (CLAUDE.md says benched code stays). |
| C2 | all CSS | Only 2 `:focus-visible` rules in the whole app. Keyboard users get the browser's default ring, which barely shows on gold. | One shared focus ring (3px espresso outline, 3px offset) for buttons, links, receipts and inputs. |
| C3 | `src/screens/me.js:45,83`, `src/screens/lastword.js:53` | Under 44px: "Add your name" (36px), "Log in" (29px), Last Word answer box (33px). | Pad them to 44px. |
| C4 | all CSS | 61 different padding values, 165 box-shadows, font sizes from 10.5px to 12.5px in 10 variants. | Define a spacing scale (4, 8, 12, 16, 24, 32, 48) and a type scale (14, 16, 20, 28, 40) once as variables, and move the worst offenders onto them. |
| C5 | `src/screens/rush.js` result | At zero, "0 found" and "0 points" say the same thing. | Show one line when they match. |
| C6 | `src/screens/rush.js:31` | "Thirty seconds. Go." has periods in a title. | Fine as is: it's a voice line, not a heading. Listed so you can veto. |
| C7 | badges on You | 8 of 9 badges show as grey ghost circles, a wall of locked things. | Show earned badges and the next one to get. The rest hide behind "See all". **Your call.** |

## Inventory: every screen and control, with a proposed verdict

Verdicts become final in Phase 2 (fixed / fine as is / needs your call).

| Screen | Control | Proposed verdict |
|---|---|---|
| Home | Logo + "Daily Dose" | fine |
| Home | Sign up (guests) | fine |
| Home | Streak pill | fine |
| Home | ⋯ About and settings | fine (has label + tooltip) |
| Home | Main button (Pull the shot / Finish X / Share your dose) | fix B1 |
| Home | 5 receipts (tap tears off into the game) | fix B2 |
| Home | Shelf of 5 mini cups | fine |
| Home | Cup with name + hovered game | fix B13 |
| Home | Friends row ("X has played 3 of 5") | fine |
| Home | Footer countdown | fine |
| Tab bar | Today / Friends / You | fix A2 |
| About pop-up | ✕ | fix A1 |
| About pop-up | Sign up / log in links | fine |
| About pop-up | Sound: on/off | fix B4 |
| About pop-up | Privacy, Terms | fix B3 |
| About pop-up | Back to the bar | fine |
| Account sheet | Sign up / Log in tabs | fine |
| Account sheet | Email, Password, Password again | fine (labels small, part of C4) |
| Account sheet | Create account / Log in | fine |
| Account sheet | I already have an account | fix B12 |
| You | Add your name | fix C3 |
| You | Sign up | fix B6 |
| You | Log in | fix C3 |
| You | Account (signed in) | fine (not seen: logged-in only) |
| You | Stats row | fine |
| You | Friends row › | fine |
| You | Badges | needs your call C7 |
| You | Your games list | fine |
| Friends | Friend code (tap to copy) | fine |
| Friends | Send it to a friend | fine |
| Friends | Their code + Add | fix B11 |
| Friends | Your name + Save | needs your call B11 |
| Friends | Friend row (expand) | fine (not seen with friends) |
| Friends | Remove friend | fine (not seen with friends) |
| Every game | Back ‹ | fine |
| Every game | ? How to play | fix B7 |
| Every game | Start | fix A3 |
| How to play | ✕ / Got it | fine |
| Last Word | Answer box | fix C3 |
| Last Word | I'm out | fine (fixed this week) |
| Last Word | Enter | fine (fixed this week) |
| Last Word | Did you mean button | fine |
| Rush | Answer box + Add | fine |
| Both | Answer box, Pass, Enter | fine |
| Ladder | Next word box, Undo, Give up | fine |
| Warmer | Guess box, Hint, Give up, Guess | fine |
| Results (all) | Next: game (gold) | fine |
| Results (all) | Share this game / Share your dose | fine |
| Results (all) | Back to the counter | fine |
| Update banner | Refresh | fine |
| Messages | One line above the main button | fine (fixed this week) |

## Batches (each safe to ship on its own)

| Batch | What | Findings | Risk |
|---|---|---|---|
| 1. Broken bits | ✕ over the title, tab bar covering content, Start button position | A1, A2, A3 | Low. CSS only. |
| 2. Home copy and receipts | Button wording, drop "Order N", bigger receipt text, name on cup | B1, B2, B13 | Low. Wording needs your OK. |
| 3. Pop-ups | About pop-up (links, sound switch, no numbers), sign-up link, How to play trimmed, demos in normal case, Ladder demo | B3, B4, B5, B7, B8, B9, B12 | Low. |
| 4. You and Friends | Sign up button colour, labels, 44px targets, name in one place | B6, B10, B11, C3 | Medium: moves the name field. Your call on B11. |
| 5. System | Focus ring, spacing and type scale variables, DESIGN.md rewrite | C2, C4, B14 | Low, but touches many lines. |
| 6. Code cleanup | Dead CSS for retired games, Rush zero line, badges | C1, C5, C7 | Your call on C1 and C7. |

**Stopping here.** Tell me which batches to do, and say yes or no to: the Wired reference, running Lighthouse for a baseline,
the "Pull the shot" wording, the name living only on You, and the badge wall.
