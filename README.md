<img src="public/icon-192.png" width="88" alt="">

# nilsbtr

The personal website of Nils Böttcher. Its homepage is one sentence, and the full stop runs through all of it.

**[Open the site](https://nilsbtr.de)**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/site-dark.webp">
  <img src="docs/images/site-light.webp" alt="Four moments of the site: the name in handwriting with a golden full stop, the stop as a breakpoint in a function, the stop lifting a barbell, and a gym tracker that can be tried in a phone">
</picture>

The full stop after the name leaves it and becomes a breakpoint in code, the load on a barbell, a pick on six strings and the handle of a slider, before it ends the sentence at the bottom. On the projects page it wakes one project after the other, and each of them can be tried right there.

Behind that is a small account system: people with an invite can sign up, and administrators manage users and invites in a dashboard.

## Built with

- [Astro](https://astro.build): public pages are static HTML, account pages are rendered on demand
- [GSAP](https://gsap.com) for the scroll journey, [Anime.js](https://animejs.com) for the code morph, the lettering and springs
- [Tailwind CSS](https://tailwindcss.com) for the account screens and tokens, scoped CSS for everything drawn by hand
- [React](https://react.dev) with [Base UI](https://base-ui.com), only on the account pages
- [Better Auth](https://www.better-auth.com) with invite-only sign-up, [Drizzle](https://orm.drizzle.team) and Postgres on [Neon](https://neon.tech)
- [Vercel](https://vercel.com) for hosting

Public pages ship no React, and nobody who prefers reduced motion downloads GSAP. CI checks both in the finished build.

## Getting started

Needs Node 22.23.4 or newer, pnpm, and Postgres for the account pages.

```sh
pnpm install
cp .env.example .env.local   # then fill in BETTER_AUTH_SECRET
pnpm db:migrate              # only for the account pages
pnpm dev                     # http://localhost:4321
```

The first account to sign up at `/signup` becomes the administrator. Everyone after that needs an invite, created in the dashboard.

| Command                      | What it does                                                       |
| ---------------------------- | ------------------------------------------------------------------ |
| `pnpm check`                 | Formatting, lint, types and tests. `pnpm fix` repairs what it can  |
| `pnpm test`                  | Only the tests, with a database in memory                          |
| `pnpm build`                 | Builds the site for Vercel                                         |
| `pnpm check:build`           | Checks what the built public pages load                            |
| `pnpm db:generate`           | Writes a migration after a change to the schema                    |
| `pnpm db:migrate`            | Applies migrations to the database in `.env.local`                 |
| `pnpm db:migrate:production` | Applies them to the live one, after asking. Needs a linked project |
| `pnpm images`                | Redraws the favicon, app icons and the picture for shared links    |

## Structure

```
src/
  pages/       addresses, which hand over to a feature
  layouts/     the frames that pages sit in
  features/    one folder per domain: home, projects, stack, legal, auth, profile, admin
  components/  shared parts, for public pages in Astro and for account pages in React
  config/      site details, navigation, social links
  lib/         helpers that are safe in the browser and on the server
  styles/      tokens, public pages, account pages
  actions/     what the dashboard can do
  server/      auth, sessions, database
drizzle/       migrations
scripts/       icons, the check of the build, migrating the live database
docs/          everything below in detail
```

- [Structure](docs/structure.md): what may use what, and how to add a page
- [Motion](docs/motion.md): how the two moving pages work, and how to add a scene or a project
- [Repository](docs/repository.md): settings and rules on GitHub

## Deployment

The site runs on [Vercel](https://vercel.com) with the preset for Astro and needs no other settings than these variables:

| Variable                    | Needed            | Value                                                             |
| --------------------------- | ----------------- | ----------------------------------------------------------------- |
| `DATABASE_URL`              | Yes               | Address of the Postgres database. Previews should have their own  |
| `BETTER_AUTH_SECRET`        | Yes               | Any long random text, for example from `openssl rand -base64 32`  |
| `PUBLIC_SITE_URL`           | For the live site | Its address, such as `https://nilsbtr.de`                         |
| `LEGAL_EMAIL`               | For the live site | Shown in the privacy policy, so visitors can ask about their data |
| `LEGAL_NAME`, `LEGAL_PHONE` | No                | Shown there as well. The name defaults to the one in `src/config` |

Migrations don't run by themselves. Apply them before the version that needs them goes live. On a new database, sign up right after the first deployment, as the first account gets all rights.

## Make it yours

The code is free to use, but the site is about one person. If you build on it, please replace:

- the name, texts and links in `src/config/` and `src/features/{home,projects,stack}/`
- the handwriting in `src/assets/handwriting.json`, and then the icons with `pnpm images`
- the privacy policy in `src/features/legal/`, which describes this site and its operator, not yours
- the address in `astro.config.ts` and `public/robots.txt`

## Contributing

Bug reports and ideas are welcome as [issues](https://github.com/nilsbtr/nilsbtr-astro/issues/new/choose). Pull requests from outside are closed, see [CONTRIBUTING](.github/CONTRIBUTING.md). Please report security problems [in private](.github/SECURITY.md).

## Credits and license

The code is available under the [MIT license](LICENSE). Some things in it belong to others:

- The fonts are under the SIL Open Font License. Their notices are in [`src/assets/fonts`](src/assets/fonts).
- The icons in the Lift Flow exhibit are from [Streamline Flex](https://www.streamlinehq.com) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- Destiny, its weapons, icons and pictures belong to Bungie. The wishlist exhibit is part of a fan project that is not affiliated with Bungie.
