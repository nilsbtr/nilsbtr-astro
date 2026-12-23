# Security

Only the version at <https://nilsbtr.de> and the current `main` get fixes.

## Report a problem

Please [report it in private](https://github.com/nilsbtr/nilsbtr-astro/security/advisories/new) and not in an issue. Say what an attacker could do and how to reproduce it. This is a hobby project, so an answer can take a few days. You will be named in the advisory if you like.

Please test on your own copy, with accounts you made there. The [README](../README.md#getting-started) says how to run one.

## What matters most here

- **Who gets in.** Accounts are for people with an invite. Nobody may create one without it, or get more rights than the invite gives.
- **The dashboard.** Only administrators may see or change other accounts and invites.
- **Personal data.** Users can export and delete theirs, and nobody else may read it.
- **The build.** Workflows and packages.

Not in scope: the services the site runs on, attacks that flood it with requests, and missing headers without a way to abuse that.
