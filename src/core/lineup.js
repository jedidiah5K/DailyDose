import { LastWord } from '../screens/lastword.js';
import { Both } from '../screens/both.js';
import { Ladder } from '../screens/ladder.js';
import { Warmer } from '../screens/warmer.js';

// Today's four games (Job, 2026-12-06: Drop benched too, "keep both and remove drop"; Emoji Decode and Imposter benched, Both in Imposter's place, Ladder back in Blend's place, "a 6th bad game ruins the vibes"), in home order. Polymorphism: the home screen and the router treat every entry as a
// plain Game (name, colour, isDone, resultLine, mount) without knowing which game it is.
export const GAMES = [new LastWord(), new Both(), new Ladder(), new Warmer()];
