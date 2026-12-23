/** The workout in the phone. The rules are those of the app, from `lib/domain` in its repository. */
export type Exercise = {
  name: string;
  target: string;
  note?: string;
  /** Seconds of rest after each set. */
  rest: number;
  /** What was lifted last time, and what the app suggests for today. */
  sets: { previous: string; kg: number; reps: number }[];
  /** Last time every set reached the top of the range, so the suggestion went up. */
  isIncrease?: boolean;
  /** Records so far: the heaviest weight and the best estimated single, in kilograms. */
  heaviest: number;
  best: number;
};

export const WORKOUT: { name: string; exercises: Exercise[] } = {
  name: "Upper A",
  exercises: [
    {
      name: "Bench press",
      target: "Target 5-8 reps · Rest 3:00",
      note: "Grip one finger outside the rings.",
      rest: 180,
      isIncrease: true,
      heaviest: 85,
      best: 107.7,
      sets: Array.from({ length: 3 }, () => ({ previous: "85 × 8", kg: 87.5, reps: 5 })),
    },
    {
      name: "Barbell row",
      target: "Target 6-10 reps",
      rest: 120,
      heaviest: 72.5,
      best: 96.7,
      sets: [
        { previous: "72.5 × 10", kg: 72.5, reps: 10 },
        { previous: "72.5 × 9", kg: 72.5, reps: 9 },
        { previous: "72.5 × 8", kg: 72.5, reps: 8 },
      ],
    },
    {
      name: "Overhead press",
      target: "Target 6-10 reps",
      rest: 120,
      heaviest: 50,
      best: 66.7,
      sets: [
        { previous: "50 × 9", kg: 50, reps: 9 },
        { previous: "50 × 9", kg: 50, reps: 9 },
        { previous: "50 × 8", kg: 50, reps: 8 },
      ],
    },
  ],
};

const BAR_KG = 20;
const PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];

/** The plates for one side of the bar, from the inside out. */
function platesFor(kg: number) {
  const plates: number[] = [];
  let left = (kg - BAR_KG) / 2;
  for (const plate of PLATES) {
    while (left >= plate - 0.001) {
      plates.push(plate);
      left -= plate;
    }
  }
  return plates;
}

export const formatKg = (kg: number) => String(Number(kg.toFixed(2)));

export const formatClock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;

/** What was done in one set. */
export type Lifted = { kg: number; reps: number };

/** Estimated weight for a single repetition, after Epley. */
export const estimateSingle = ({ kg, reps }: Lifted) => (reps === 1 ? kg : kg * (1 + reps / 30));

/** Whether a set is heavier than ever, or worth more. Differences below the decimal shown don't count. */
export const beatsRecord = ({ heaviest, best }: Pick<Exercise, "heaviest" | "best">, set: Lifted) =>
  set.kg > heaviest || estimateSingle(set) > best + 0.05;

/** Everything that was moved, in kilograms. */
export const volumeOf = (sets: readonly Lifted[]) =>
  sets.reduce((sum, { kg, reps }) => sum + kg * reps, 0);

/** The drawing of the app, `lib/widgets/bar_view.dart`, with larger plates so their labels stay legible. */
const SHAFT = 40;
const COLLAR = 4;
const PLATE = 17;
const TIP = 6;
const HEIGHT = 44;
const LOWEST = 32;

/** So that "1.25" fits on the smallest plate. */
const LABEL_SIZES = [12, 12, 10.5, 9.5];

/** The loaded bar as SVG. Heavier plates are taller and stronger in color. */

export function drawBar(kg: number) {
  const plates = platesFor(kg);
  const sleeve = COLLAR + Math.max(3, plates.length) * PLATE + TIP;
  const width = SHAFT + 2 * sleeve;
  const middle = HEIGHT / 2;
  const box = (x: number, w: number, h: number, r: number, attributes = "") =>
    `<rect x="${x}" y="${middle - h / 2}" width="${w}" height="${h}" rx="${r}"${attributes}/>`;

  let drawing = box(sleeve, SHAFT, 4, 0);
  for (const side of [-1, 1]) {
    const start = side > 0 ? sleeve + SHAFT : sleeve;
    const from = (offset: number, w: number) => (side > 0 ? start + offset : start - offset - w);
    drawing += box(from(0, sleeve), sleeve, 8, 2) + box(from(0, COLLAR - 1), COLLAR - 1, 16, 1);
    plates.forEach((plate, index) => {
      const share = Math.min(1, plate / 25) ** 0.7;
      const x = from(COLLAR + index * PLATE, PLATE - 1);
      const label = String(plate);
      const turn =
        label.length > 1 ? ` transform="rotate(-90 ${x + PLATE / 2 - 0.5} ${middle})"` : "";
      drawing +=
        `<g class="plate${share > 0.7 ? " is-strong" : ""}" style="--share:${share.toFixed(3)}">` +
        box(x, PLATE - 1, LOWEST + (HEIGHT - LOWEST) * share, 3) +
        `<text x="${x + PLATE / 2 - 0.5}" y="${middle}" font-size="${LABEL_SIZES[label.length - 1]}"${turn}>${label}</text></g>`;
    });
  }
  return { width, height: HEIGHT, drawing };
}
