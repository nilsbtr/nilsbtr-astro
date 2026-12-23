/**
 * The piece the player plays: six bars of picked chords on the six strings from
 * the scene before, and a last chord that rings out.
 */
export type Note = { time: number; string: number; fret: number; strength: number };

const EIGHTH = 0.29;

/** Frets from the lowest string to the highest. */
const EM7 = [0, 2, 2, 0, 3, 0];
const G = [3, 2, 0, 0, 3, 3];
const D = [2, 0, 0, 2, 3, 2];
const C = [0, 3, 2, 0, 3, 0];

const BARS: { chord: number[]; bass: number }[] = [
  { chord: EM7, bass: 0 },
  { chord: G, bass: 0 },
  { chord: D, bass: 0 },
  { chord: C, bass: 1 },
  { chord: EM7, bass: 0 },
  { chord: D, bass: 0 },
];

const PATTERN = [null, 3, 4, 5, 3, 4, 2, 3];

const picked = BARS.flatMap(({ chord, bass }, bar) =>
  PATTERN.map((string, beat): Note => {
    const index = string ?? bass;
    return {
      time: (bar * PATTERN.length + beat) * EIGHTH,
      string: index,
      fret: chord[index],
      strength: beat === 0 ? 0.9 : beat % 2 === 0 ? 0.6 : 0.45,
    };
  })
);

const end = BARS.length * PATTERN.length * EIGHTH;

export const PIECE: readonly Note[] = [
  ...picked,
  ...EM7.map((fret, string): Note => ({
    time: end + string * 0.045,
    string,
    fret,
    strength: 0.7,
  })),
];

/** Until the last chord has faded, in seconds. */
export const PIECE_SECONDS = 17;
