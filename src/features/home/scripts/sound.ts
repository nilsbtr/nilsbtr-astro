import { PIECE } from "../piece";

/** Open strings of a guitar, low to high, in hertz. */
const NOTES = [82.41, 110, 146.83, 196, 246.94, 329.63];

let context: AudioContext | null = null;
let output: GainNode | null = null;
const strings: AudioBuffer[] = [];

let areStringsAudible = false;
let piece: { gain: GainNode; sources: AudioBufferSourceNode[] } | null = null;

/**
 * A plucked string by Karplus and Strong: a burst of noise runs around a loop
 * as long as one period, and loses a little of its edge every time.
 */
function renderString(audio: AudioContext, frequency: number) {
  const seconds = 2.6;
  const buffer = audio.createBuffer(1, audio.sampleRate * seconds, audio.sampleRate);
  const samples = buffer.getChannelData(0);
  const period = Math.round(audio.sampleRate / frequency);

  for (let i = 0; i < period; i++) samples[i] = Math.random() * 2 - 1;
  for (let i = period + 1; i < samples.length; i++) {
    samples[i] = 0.4975 * (samples[i - period] + samples[i - period - 1]);
  }
  return buffer;
}

/** Sound only ever starts from a click, which is also what browsers require. */
function wake() {
  context ??= new AudioContext();
  if (!output) {
    output = context.createGain();
    output.gain.value = 0.32;
    const warmth = context.createBiquadFilter();
    warmth.type = "lowpass";
    warmth.frequency.value = 2400;
    output.connect(warmth).connect(context.destination);
    NOTES.forEach((note, index) => (strings[index] = renderString(context!, note)));
  }
  return context.resume();
}

function pluck(
  index: number,
  strength: number,
  { fret = 0, at = 0, into }: { fret?: number; at?: number; into: AudioNode }
) {
  const source = context!.createBufferSource();
  const volume = context!.createGain();
  source.buffer = strings[index];
  source.playbackRate.value = 2 ** (fret / 12);
  volume.gain.value = strength;
  source.connect(volume).connect(into);
  source.start(at);
  return source;
}

/** Resolves once they can be heard, which takes a moment the first time. */
export async function setStringsAudible(on: boolean) {
  areStringsAudible = on;
  if (on) await wake();
}

export function playString(index: number, strength: number) {
  if (!areStringsAudible || !output || context?.state !== "running") return;
  pluck(index, Math.min(1, 0.25 + strength * 0.75), { into: output });
}

/** Plays the piece from `offset` seconds in. */
export function startPiece(offset: number) {
  void wake();
  stopPiece();
  const gain = context!.createGain();
  gain.connect(output!);
  const now = context!.currentTime + 0.04;
  piece = {
    gain,
    sources: PIECE.filter((note) => note.time >= offset).map((note) =>
      pluck(note.string, note.strength, {
        fret: note.fret,
        at: now + note.time - offset,
        into: gain,
      })
    ),
  };
}

export function stopPiece() {
  if (!piece || !context) return;
  const { gain, sources } = piece;
  gain.gain.setTargetAtTime(0, context.currentTime, 0.04);
  for (const source of sources) source.stop(context.currentTime + 0.25);
  piece = null;
}
