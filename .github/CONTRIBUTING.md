# Contributing

**Pull requests from outside are closed.** GitHub only lets collaborators open them, because this is a personal website. You are welcome to fork it and [make it yours](../README.md#make-it-yours).

What helps a lot:

- [Report a bug](https://github.com/nilsbtr/nilsbtr-astro/issues/new?template=bug.yml)
- [Suggest an idea](https://github.com/nilsbtr/nilsbtr-astro/issues/new?template=idea.yml)

Please report security problems [in private](SECURITY.md).

The rest of this page is for collaborators.

## Set up

The [README](../README.md#getting-started) says how to start the site and lists all commands. [docs/structure.md](../docs/structure.md) shows where things belong, and [docs/motion.md](../docs/motion.md) how the homepage and the projects page move.

## Before a pull request

```sh
pnpm fix && pnpm check && pnpm build && pnpm check:build
```

- One topic per pull request. For anything larger, open an issue first.
- The title follows [Conventional Commits](https://www.conventionalcommits.org) and says what changes, as an instruction: "feat: Add a scene about cooking". It becomes the commit on `main`, because pull requests are squashed.
- What fails quietly gets a test, next to the code it tests. That goes for everything about who may do what.
- Pages work with the keyboard, on a phone, in both themes, with reduced motion and without JavaScript.
- Public pages ship no React.
- A change to the database comes with its migration from `pnpm db:generate`. The site and its database are not updated at the same moment, so the version before has to work with the new tables too.

## License

Contributions are published under the [MIT license](../LICENSE) of the project.
