import { LastWord } from '../screens/lastword.js';
import { Rush } from '../screens/rush.js';
import { Both } from '../screens/both.js';
import { Ladder } from '../screens/ladder.js';
import { Warmer } from '../screens/warmer.js';

// Today's five games (Job, 2026-12-06: Both back next to Rush, "use both"; Drop benched too, "keep both and remove drop"; later the same day Rush came back in Both's place, Job: "remove the both game"; Emoji Decode and Imposter benched, Both in Imposter's place, Ladder back in Blend's place, "a 6th bad game ruins the vibes"), in home order. Polymorphism: the home screen and the router treat every entry as a
// plain Game (name, colour, isDone, resultLine, mount) without knowing which game it is.
export const GAMES = [new LastWord(), new Rush(), new Both(), new Ladder(), new Warmer()];
