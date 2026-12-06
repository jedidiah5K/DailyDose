# Daily Dose: notes for Claude

A daily games hub (NYT Games style): one home screen, a new puzzle in each game every day, reset at 00:00 in the player's own time zone (the app sends `x-dose-tz`; the server works out "today" in `dose_today()`). Owner: **Job** (not a professional developer: plain, short explanations; result first).

- Live beta: https://daily-dose-azure.vercel.app. Vercel project `daily-dose` deploys every push to `claude/vault-supabase` (the repo's only branch, so it is production). **Ask Job before pushing.**
- Repo: github.com/jedidiah5K/DailyDose (private).
- Full brief: Job's build prompt (lineup, rules, Pro, security checklist). Lineup (Job, 2026-11-21), in home order: The Shot (1 question, 7 s), Imposter (tap the one of four that doesn't belong, 5 rounds), Blend, Drop (higher/lower, pot doubles, bank or bust; key 'hilo' because 'drop' is the retired game), Missing Link, Emoji Decode (name it from emojis, start with 2, up to 6, 5 a day). Benched 2026-11-21: Rush and Ladder (code and results stay; hidden prototype Queue at #queue, answers still in the browser). Screens are plain for now: the coffee-shop look is being designed in another conversation. Each game should give a different feeling (mind-reading, panic, snap, nerve, aha, calm). Benched: Hunch. Retired: Rewire, Tangle, Anagram, old Drop, Mind Meld, Last Stand, Cipher (code and old results stay). Also built: You screen (stats + badges), Friends (typed friend codes, no invite links). Not yet: World Tower, admin page, notifications. Later drops: Bluff, Zoom, Echo.
- **This copy (branch `oop-final`, folder D:/DailyDose-OOP) is Job's school final project (Software Engineering / OOP, due 2026-12-07).** Not deployed; the live app stays on `claude/vault-supabase`.
- OOP structure: `src/core/Screen.js` (abstract: mount/unmount/render), `src/core/Game.js` (abstract Game extends Screen: private name/colour/key, isDone, isStarted, abstract resultLine and stamp), one subclass per game in `src/screens/*.js` (TheShot, Imposter, Blend, Drop, MissingLink, EmojiDecode), `Hub`, `YouScreen`, `FriendsScreen` extend Screen, `src/core/lineup.js` holds the six Game objects, `Store` class (private key and data) in `src/lib/store.js`. The router in main.js only calls mount()/unmount().
- Look now (Job, 2026-12-05): the espresso bar. Dark roast #2B1B12, foam #F2E6D8 cards, crema #E3A857 buttons with a raised edge. Home: greeting, the next game written on a takeaway cup in marker (`src/ui/cup.js`, used on every intro and result card too), today's games as order tickets on a rail, stamped with your score (Game.stamp). The Shot's clock is a draining shot glass. Fonts (self-hosted): Unbounded for titles, Figtree to read, Permanent Marker only for "handwritten" bits. Styles: `src/ui/espresso.css` (game screens), `src/ui/home.css`. Pixel art and the benched screens were removed from this copy. Mockups: design/looks.html.
- Old look (Job's calls, 2026-10-26, replaced): home is the day's newspaper, "The Daily Dose": masthead, a top story (next game, big Play, faded "up for grabs" sticker), a 2-column grid with one story per game. **A story is only the game's name, big serif** — Job cut the descriptive joke lines and the dek the same night, and asked for the names enlarged to fill the space they left. Solving a game slaps its sticker on its story (worn, squiggly-edged square in the game colour, `src/ui/stickers.js`). All six = "EXTRA! EXTRA!" box + Sticker Bomb share card (dark card, sticker pile, the streak as a small line under the date; `src/ui/card.js`). Floating tab bar (Today, Friends, You). Instrument Serif headlines, Geist body, Geist Mono labels. Each game: shared header + How to play pop-up (`src/ui/shell.js`). Rejected so far: neon night city, plain NYT copy, big colour tiles, sky+moon home, retro stickers, per-game joke headlines on home. Design concepts live on a private canvas (claude.ai/artifact/535JyRRVgKcSJUhSMf5RjA).

## Difficulty rule for every game (Job, 2026-10-26)
Hard enough that people get annoyed they can't solve it, but keep wanting more. Every game needs:
- **Near-miss feedback** that shows how close you were (lit buildings, crossings left, letters in the right spot, first-letter hint, % off), so a miss feels like "I see it now", never "the game is broken".
- **An "aha"**: simple rules, dense solution space; brute force should stall (Missing Link mixes answer-before and answer-after clues).
- **Unfinished tension**: a started-but-unfinished game shows a half-full circle on home ("pick it back up"); the moon isn't full until everything is done.
- **Zero-friction retry**: undo, skip-and-come-back, no long animations or resets between tries.
Tuning so far: Rewire boards 4-6 wide, 3 stars within 25% of par; Tangle 8-11 dots, about 1.75 strings per dot.

## Ground rules
- Ask first: spending money, publishing, renaming, changing game rules or free vs Pro, touching KeepUp/JobDone/Petal data.
- Email + password only, no magic links, no email confirmation. Guests play via Supabase anonymous sign-in and can add an email/password later (same user id).
- Answers and solutions never reach the browser before the player answers: games are checked in Postgres functions (`security definer`).
- Rankings use only what the server measures (time, server-replayed shots). Rewire taps are counted on the phone: they set your stars, never your rank.
- Friends see each other's name and tonight's results only (`dose_friends_today` strips answers and the Hunch theme). Names go through `dose_set_name` (1-20 chars, no HTML/invisible chars) and are escaped in the app. Friend-code tries: 10 an hour, logged in `dose_security_events` for a day.
- Tables are reached only through functions, plus reading your own finished plays (`myResults`). Helper functions are revoked from the app's roles. Run the Supabase security advisor after DDL.
- No secrets in git. The Supabase publishable key in `src/lib/cloud.js` is public by design.

## Stack
- Vanilla JS + Vite PWA (same as KeepUp). Fonts: Instrument Serif, Geist, Geist Mono. Sounds are synthesised (Web Audio) in `src/ui/feedback.js`.
- Supabase project **"JobDone"** (capital J, ref `xgmwqpasogwlvtjaapwo`), shared with KeepUp (`keepup_`) and Petal (`petal` schema). Every Daily Dose table/function starts with `dose_`.
- Migrations in `supabase/migrations/` (numbered, safe to run twice).

## Layout
```
src/main.js              hash router (#rewire, #me, #friends ...), history sync, new-badge banners
src/screens/hub.js       home: GAMES list (add new games here: key, name, colour, result line), the newspaper and stickers
src/screens/rewire.js    Rewire play/solve/result     src/games/rewireLogic.js  generator + uniqueness solver
src/screens/hunch.js     Hunch slider/reveal/summary  content/hunch.json         questions (with sources)
src/screens/tangle.js    Tangle: drag dots apart      src/games/tangleLogic.js  crossing check + knot maker (same rules in dose_tangle_bad)
src/screens/link.js      Missing Link: 3 clues, 1 word content/link.json         5 links a day (answers stay on the server)
src/screens/blend.js     Blend: 5 typed prompts, 20 s  content/blend.json        answer lists + guessed weights (tools/blend-gen.mjs)
src/screens/shot.js      The Shot: 1 question, 7 s     content/shot.json         (tools/daily-gen.mjs makes Shot, Rush, Drop)
src/screens/rush.js      Rush: 30 s, many answers      content/rush.json         borrows Blend's lists
src/screens/drop.js      Drop (key hilo): higher/lower content/drop.json         number pools; chains of 12
src/screens/anagram.js   Anagram: 5 words, short-long content/anagram.json      words; scrambles made by tools/words-gen.mjs
src/screens/emoji.js     Emoji Decode               content/emoji.json        emojis + answers (dose_emoji_*)
src/screens/imposter.js  Imposter                   content/imposter.json     names, imposter last in the file (dose_imposter_*)
src/screens/ladder.js    Ladder (benched): word to word         content/words4.txt        word list (also in dose_words)
src/lib/cloud.js         Supabase calls               src/lib/store.js          local state ('dose:v1'), streaks, mergeResults
src/screens/me.js        You: name, account, stats    src/lib/badges.js         badges, worked out from results (nothing stored)
src/screens/friends.js   friend codes, friends list, friends on result screens and the home row
src/ui/card.js           LINEUP: each game's name, colour and result line (share card, friends, stats)
tools/*-gen.mjs          make puzzle content as SQL (random secret per run; output *.local.sql is gitignored)
```

## Content
- `dose_puzzles` (game, day, content). No client access; only the `dose_<game>_start` functions hand out today's puzzle.
- Loaded to (checked 2026-11-15): Blend 28 Nov, Rush 7 Dec, Drop 13 Dec, The Shot 15 Dec (pop culture is the main theme from 16 Nov, Krillion-style twists in Blend from 29 Nov). Themed days: Movie Monday, Throwback Thursday, Music Friday (`themeToday` in src/ui/shell.js); Drop and Rush days were reordered in the database to fit (The Shot stays unthemed: one question, so a theme would favour some players; Job 2026-11-15), so re-running a generator reshuffles unplayed days: re-check themed days after loading, Ladder 10 Dec (detour pairs only from 22 Nov), Missing Link 24 Dec, Emoji Decode and Imposter 9 Dec (Imposter names are shuffled when loaded). Write more Blend, Drop, Rush and Shot days soon: they run out first. Load by pasting rows from the generators into SQL (one row per line). Hunch answers, Missing Link clues and Anagram words need Job's review (days added 2026-11-11 are in content/added-2026-11.json; older days recycled, Job OK'd). Check end dates often: a game with no puzzle says "not ready yet". Generators: tools/rewire-gen.mjs, tangle-gen.mjs, ladder-gen.mjs (content/words4.txt), words-gen.mjs (Missing Link + Anagram from content/*.json).
- Drop runs in the Edge Function `dose-drop` (replays shots server-side). Everything else is Postgres functions `dose_<game>_*`.

## Commands
```
npm install
npm run dev     # http://localhost:5173
npm test
npm run build
```
