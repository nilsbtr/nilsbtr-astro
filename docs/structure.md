# Structure

Where things are, and what may use what.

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

## Add a page

- For everyone: an Astro file in `src/pages/` with the `Site` layout around it. Its styles, lint rules and the sitemap find it by themselves, and `NAV_ITEMS` in `src/config/navigation.ts` puts it in the header.
- Behind the login: the `Account` layout instead, and `export const prerender = false`. **Add its path to `src/middleware.ts`, which is what keeps others out.** Then name it where the others are named: in `eslint.config.mjs`, `UNLISTED` in `astro.config.ts`, and `account.css` and `site.css` in `src/styles/`.
