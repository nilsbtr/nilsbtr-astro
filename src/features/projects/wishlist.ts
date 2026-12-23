/** Some of what a Fatebringer can drop with, as on the first page of the editor. */
export const COLUMNS = [
  {
    label: "Barrel",
    perks: [
      "Arrowhead Brake",
      "Corkscrew Rifling",
      "Extended Barrel",
      "Hammer-Forged Rifling",
      "Smallbore",
    ],
  },
  {
    label: "Trait 1",
    perks: ["Explosive Payload", "Kinetic Tremors", "Osmosis", "Opening Shot", "Rewind Rounds"],
  },
  {
    label: "Trait 2",
    perks: ["Firefly", "Frenzy", "One for All", "Precision Instrument", "Binary Orbit"],
  },
] as const;

/** For every column the picked perks, most wanted first. The line through them draws the logo. */
export type Picks = number[][];
export const FIRST_PICKS: Picks = [[2], [3, 0], [0]];

/** What a column asks for. */
export const describePicks = (count: number) =>
  count === 0 ? "Anything" : count === 1 ? "Must have" : `One of ${count}`;

const joined = (words: string[], last: string) =>
  words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} ${last} ${words.at(-1)}`;

/** The wish as a sentence. */
export function describeWish(picks: Picks) {
  const wishes = picks.flatMap((picked, column) =>
    picked.length
      ? [
          joined(
            picked.map((perk) => COLUMNS[column].perks[perk]),
            "or"
          ),
        ]
      : []
  );
  if (!wishes.length) return "Any copy will do.";
  // A comma keeps "a or b" and "c" apart.
  const text =
    wishes.length > 1 ? `${wishes.slice(0, -1).join(", ")}, and ${wishes.at(-1)}` : wishes[0];
  return `DIM looks for ${text}.`;
}

/** How many different copies there are, and how many of them fit. */
export const countCopies = (picks: Picks) =>
  picks.reduce(
    ({ all, fitting }, picked, column) => {
      const { length } = COLUMNS[column].perks;
      return { all: all * length, fitting: fitting * (picked.length || length) };
    },
    { all: 1, fitting: 1 }
  );

export const fits = (picked: readonly number[], perk: number) =>
  picked.length === 0 || picked.includes(perk);

/** The logo on a 64 by 64 grid: one lit perk in each of three columns, joined to a check. */
export const LOGO = {
  sockets: [
    [16, 32],
    [32, 48],
    [48, 16],
  ],
  part: "M21.66 26.34L27.85 32.53A2 2 0 0 0 31.05 32.01L40.84 12.42A8 8 0 0 1 55.16 19.58L39.16 51.58A8 8 0 0 1 26.34 53.66L10.34 37.66A8 8 0 0 1 21.66 26.34Z",
} as const;
