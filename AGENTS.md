# For coding agents

A personal website in Astro. The [README](README.md) lists the commands. Read [docs/structure.md](docs/structure.md) before adding files, and [docs/motion.md](docs/motion.md) before touching the homepage or the projects page.

## Working on it

- Start the dev server in the background with `pnpm exec astro dev --background`. `astro dev status`, `logs` and `stop` manage it.
- Before you call something done: `pnpm check && pnpm build && pnpm check:build`.
- Look at the result in a browser. Most of this site is motion, which no test covers: both themes, a phone, and reduced motion.

## Rules

- Public pages ship no React, and reduced motion loads no GSAP.
- Imports go one way, and features never import each other. ESLint says so if they do. Move what two of them need to `components/` or `lib/`, instead of silencing it.
- A new page behind the login has to be added to `src/middleware.ts`.
- Change the database schema with `pnpm db:generate`, never by editing a migration that exists.
- Never run `pnpm db:migrate:production` or `pnpm db:push`, and don't read `.env.local`.
- Dependencies stay few. The versions in `pnpm-workspace.yaml` have a reason, which stands next to them.

## Astro

This version is newer than most training data. Look things up in the [documentation](https://docs.astro.build), above all [routing](https://docs.astro.build/en/guides/routing/), [framework components](https://docs.astro.build/en/guides/framework-components/), [actions](https://docs.astro.build/en/guides/actions/) and [environment variables](https://docs.astro.build/en/guides/environment-variables/).
