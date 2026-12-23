// Draws the favicon, app icons and social preview from the handwriting outlines.
// Run `pnpm images` after changing the name, the colors or this file.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const INK = "#141412";
const PAPER = "#faf8f2";
const SAND = "#dcc294";

const handwriting = JSON.parse(
  await readFile(new URL("../src/assets/handwriting.json", import.meta.url), "utf8")
);
const { letters, dot } = handwriting.nils;
const out = (name) => new URL(`../public/${name}`, import.meta.url);

/** The initial and the full stop. `radius` rounds the tile; `inset` keeps the mark off its edges. */
function icon({ radius = 0, inset = 0 }) {
  const scale = (1 - inset * 2) * 0.108;
  const offset = 64 * inset;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${radius}" fill="${INK}"/>
  <g transform="translate(${offset} ${offset}) scale(${1 - inset * 2})">
    <path transform="translate(-1.5 53) scale(${scale / (1 - inset * 2) / 1.55})" fill="${PAPER}" d="${letters[0].d}"/>
    <circle cx="51" cy="47" r="7" fill="${SAND}"/>
  </g>
</svg>
`;
}

const png = (svg, size) => sharp(Buffer.from(svg), { density: 600 }).resize(size, size).png();

/** Wraps a PNG in an ICO container, for browsers that ask for /favicon.ico. */
function toIco(image, size) {
  const header = Buffer.alloc(22);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(1, 4);
  header.writeUInt8(size, 6);
  header.writeUInt8(size, 7);
  header.writeUInt16LE(1, 10);
  header.writeUInt16LE(32, 12);
  header.writeUInt32LE(image.length, 14);
  header.writeUInt32LE(22, 18);
  return Buffer.concat([header, image]);
}

const preview = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
  <defs><radialGradient id="glow"><stop stop-color="${SAND}" stop-opacity=".2"/><stop offset=".45" stop-color="${SAND}" stop-opacity=".07"/><stop offset="1" stop-color="${SAND}" stop-opacity="0"/></radialGradient></defs>
  <rect width="1200" height="630" fill="${INK}"/>
  <circle cx="1010" cy="462" r="620" fill="url(#glow)"/>
  <g transform="translate(128 520) scale(.6)">
    ${letters.map((letter) => `<path fill="${PAPER}" d="${letter.d}"/>`).join("")}
    <circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" fill="${SAND}"/>
  </g>
</svg>`;

const small = icon({ radius: 14 });
const full = icon({ inset: 0.08 });
const maskable = icon({ inset: 0.16 });

await Promise.all([
  writeFile(out("favicon.svg"), small),
  writeFile(out("favicon.ico"), toIco(await png(small, 32).toBuffer(), 32)),
  png(full, 180).toFile(out("apple-touch-icon.png").pathname),
  png(full, 192).toFile(out("icon-192.png").pathname),
  png(full, 512).toFile(out("icon-512.png").pathname),
  png(maskable, 512).toFile(out("icon-maskable-512.png").pathname),
  sharp(Buffer.from(preview)).png({ palette: true, colors: 256 }).toFile(out("og.png").pathname),
]);
