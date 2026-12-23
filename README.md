# nilsbtr

The personal website at [nilsbtr.de](https://nilsbtr.de).

The homepage is one sentence. The full stop after the name leaves it, runs through every clause (a breakpoint in code, the load on a barbell, a pick on six strings, the handle of a slider) and ends the sentence at the bottom. On the projects page it leaves the title and wakes one project after the other, and each of them can be tried right there.

## Built with

- [Astro](https://astro.build): public pages are static HTML, account pages are rendered on demand
- [Tailwind CSS](https://tailwindcss.com) for the account screens and tokens, scoped CSS for everything drawn by hand
- [GSAP](https://gsap.com) for the scroll journey, [Anime.js](https://animejs.com) for the code morph, the lettering and springs
- [React](https://react.dev) with [Base UI](https://base-ui.com), only on the account pages
- [Better Auth](https://www.better-auth.com) with invite-only sign-up, [Drizzle](https://orm.drizzle.team) and Postgres on [Neon](https://neon.tech)
- [Vercel](https://vercel.com) for hosting

## Getting started

```sh
pnpm install
cp .env.example .env.local   # then fill it in
pnpm db:migrate
pnpm dev
```

The first account to sign up becomes the administrator. Everyone after that needs an invite, created in the dashboard.

| Command            | What it does                                       |
| ------------------ | -------------------------------------------------- |
| `pnpm dev`         | Starts the dev server                              |
| `pnpm build`       | Builds the site for Vercel                         |
| `pnpm typecheck`   | Checks types in Astro, TypeScript and React files  |
| `pnpm lint`        | Runs ESLint, including the module boundaries below |
| `pnpm test`        | Runs the tests, with a database in memory          |
| `pnpm check:build` | Checks what the built public pages load            |
| `pnpm format`      | Formats everything                                 |
| `pnpm db:generate` | Writes a migration after a change to the schema    |
| `pnpm db:migrate`  | Applies migrations                                 |
| `pnpm images`      | Redraws the favicon, app icons and social preview  |

## Structure

```
src/
├── pages/       Routes. They hand over to a feature, unless all they have is a list or a few lines
├── layouts/     The frames pages sit in: Site and Legal for everyone, Account behind the login
├── features/    One folder per domain
│   ├── home/    The sentence: `scenes.ts` describes it, `Journey.astro` holds it
│   ├── projects/  The projects and the working exhibits for them
│   ├── stack/   legal/   auth/   profile/   admin/
├── components/
│   ├── site/    For public pages, in Astro
│   ├── shared/  For account pages, in React
│   └── ui/      The controls those are made of
├── config/      Site details, navigation, social links
├── lib/         Helpers that are safe in the browser and on the server
│   └── motion/  What the homepage and the projects page move with
├── styles/      `theme.css` for all, `site.css` for public pages, `legal.css` and `account.css` for the rest
├── actions/     The dashboard's server actions
└── server/      Auth, sessions, database client and schema
```

Dependencies point one way, `pages → layouts → features → components / config / lib`, and features never import from each other. Server code, and packages that only work there, are for pages, actions and the `server/` folder of a feature. ESLint follows every import and enforces that, see `eslint-boundaries.mjs`.

Public pages ship no React and no styles of the account pages, and nobody who prefers reduced motion downloads GSAP. ESLint warns early, and `pnpm check:build` follows the scripts of the finished pages to make sure. CI runs both.

Tests sit next to what they test. They cover what fails quietly: who may sign up, the way the dot finds around words, and the rules inside the exhibits.

To add a page:

- For everyone: an Astro file in `src/pages/` with the `Site` layout around it. Its styles, lint rules and the sitemap find it by themselves, and `NAV_ITEMS` in `src/config/navigation.ts` puts it in the header.
- Behind the login: the `Account` layout instead, and `export const prerender = false`. **Add its path to `src/middleware.ts`, which is what keeps others out.** Then name it where the others are named: in `eslint.config.mjs`, `UNLISTED` in `astro.config.ts`, and `account.css` and `site.css` in `src/styles/`.

### How the homepage moves

`journey.ts` smooths the scroll position into one playhead and hands every scene its own progress from 0 to 1. A scene answers two questions: what does it look like at this progress, and where is the dot. Between scenes the dot follows a line it draws on the page. Visitors who prefer reduced motion, or have no JavaScript, get the same sentence as plain sections.

To add a scene:

1. Add its clause to `CLAUSES` in `src/config/navigation.ts`, somewhere before the last one, whose scene ends the sentence and floods the page. The clause is also its address, and TypeScript now names every place that misses something.
2. Say in `scenes.ts` how long it is scrolled and which way the dot takes to it.
3. Draw it as an Astro component, place it in `Journey.astro`, and write its script, which `journey.ts` starts. `scripts/scene.ts` has what a script gets and what it answers.
4. If it has something to press, make that work without motion too, in `scripts/static.ts`.
5. Say it in the last sentence as well, in `Contact.astro`.

### How the projects page works

`scripts/tour.ts` leads the dot from the title past every project to the last sentence. It slips behind the dark screen of an exhibit, opens it and grows into a disc in that project's color. `scripts/wake.ts` tells the exhibit that it's its turn, and with `scripts/hand.ts` the dot shows there how it works, until a visitor takes over. Everything scrolls normally. With reduced motion or without JavaScript the exhibits are open from the start.

To add a project:

1. Describe it in `src/features/projects/data.ts`. Its texts, links, colors and place on the page, the first sentence and the data for search engines all come from there.
2. Build its exhibit as an Astro component with a `<Disc />`, something to try, and a dark screen that says which part is which: `data-glass` is the screen, `data-lights-up` the picture on it, and `data-sinks` whatever rises with the dot. `Project.astro` does the rest.
3. Load its script with `onApproach` and let it begin with `onWake`, both from `scripts/wake.ts`.
4. Name it in `EXHIBITS` in `Tour.astro`, and in the description in `src/pages/projects.astro`.

The third exhibit is the homepage itself in a small window, so it never goes out of date.

## License

[MIT](LICENSE). The fonts keep their own licenses, see `src/assets/fonts`. The icons in the Lift Flow exhibit are from [Streamline Flex](https://www.streamlinehq.com) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Destiny and its pictures belong to Bungie.
