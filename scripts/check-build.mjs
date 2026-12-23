/**
 * Looks at the finished public pages, as a single import is enough to break
 * what they promise: no React and no styles of the account pages at all, and no
 * GSAP but for the scripts that only start where motion is welcome. Run it
 * after `pnpm build`.
 */
import { globSync, readFileSync } from "node:fs";
import { join, posix } from "node:path";
import { gzipSync } from "node:zlib";

const OUT = ".vercel/output/static";

/** Belongs to the account pages, though everyone gets the same one. */
const ACCOUNT_PAGES = ["login/index.html"];

/** What `startPage` in `lib/motion/preference.ts` loads as `moving`, and all that may need GSAP. */
const MOVING = /(^|\/)(journey|tour)\.[^/]+\.js$/;

/** Words that only the library itself has in its code, and `account.css` in its styles. */
const REACT = "react.transitional.element";
const GSAP = "GreenSock";
const ACCOUNT_STYLES = "@keyframes settle";

/** How much script a page may load before it has asked for anything, in KB when compressed. */
const BUDGET = 10;

const read = (path) => readFileSync(join(OUT, path), "utf8");
const matches = (text, pattern) => Array.from(text.matchAll(pattern), ([, address]) => address);

/** Every script that `entries` lead to: right away, or later as well, except for what is behind `skip`. */
function reach(entries, { later = true, skip } = {}) {
  const found = new Set();
  const visit = (path) => {
    if (found.has(path) || skip?.test(path)) return;
    found.add(path);
    const code = read(path);
    const next = matches(code, /(?:from|import)\s*["'`](\.[^"'`]+\.js)["'`]/g);
    if (later) next.push(...matches(code, /import\(\s*["'`](\.[^"'`]+\.js)["'`]/g));
    for (const address of next) visit(posix.join(posix.dirname(path), address));
  };
  entries.forEach(visit);
  return [...found];
}

const pages = globSync("**/*.html", { cwd: OUT }).filter((page) => !ACCOUNT_PAGES.includes(page));
const problems = [];
const moving = new Set();

for (const page of pages) {
  const html = read(page);
  const entries = matches(html, /<script[^>]+src="\/([^"]+\.js)"/g);
  entries.push(...matches(html, /import\s*\(?["'`]\/([^"'`]+\.js)["'`]/g));
  const styles = matches(html, /<link[^>]+href="\/([^"]+\.css)"/g).map(read);

  if (html.includes("<astro-island")) problems.push(`${page} has a React island`);
  if ([html, ...styles].some((text) => text.includes(ACCOUNT_STYLES))) {
    problems.push(`${page} has the styles of the account pages`);
  }
  for (const path of reach(entries)) {
    if (MOVING.test(path)) moving.add(path);
    if (read(path).includes(REACT)) problems.push(`${page} leads to React in ${path}`);
  }
  for (const path of reach(entries, { skip: MOVING })) {
    if (read(path).includes(GSAP)) {
      problems.push(`${page} leads to GSAP without asking for motion, in ${path}`);
    }
  }
  const eager = reach(entries, { later: false });
  const weight = eager.reduce((sum, path) => sum + gzipSync(read(path)).length, 0) / 1024;
  if (weight > BUDGET) {
    problems.push(
      `${page} loads ${weight.toFixed(1)} KB of scripts right away: ${eager.join(", ")}`
    );
  }
  if (entries.length === 0) problems.push(`${page} has no scripts, so this check may be blind`);
}

if (pages.length === 0) problems.push(`There are no pages in ${OUT}. Has the site been built?`);
if (moving.size !== 2) problems.push("The scripts with motion have other names now, see MOVING");
for (const problem of problems) console.error(problem);
if (problems.length > 0) process.exit(1);
console.log(
  `${pages.length} public pages without React, and with GSAP only where motion is welcome.`
);
