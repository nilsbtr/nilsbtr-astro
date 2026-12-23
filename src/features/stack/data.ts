import {
  siApachemaven,
  siAstral,
  siAstro,
  siBaseui,
  siBetterauth,
  siCloudflarepages,
  siConvex,
  siDocker,
  siDrizzle,
  siEslint,
  siFastapi,
  siFlask,
  siFlutter,
  siFramer,
  siGin,
  siGit,
  siGithubactions,
  siGo,
  siGsap,
  siHetzner,
  siJinja,
  siNextdotjs,
  siOpenjdk,
  siOxc,
  siPnpm,
  siPostgresql,
  siPrettier,
  siPydantic,
  siPytest,
  siPython,
  siRadixui,
  siRailway,
  siReact,
  siReacthookform,
  siReactquery,
  siRuff,
  siShadcnui,
  siSpringboot,
  siSqlalchemy,
  siTailwindcss,
  siTanstack,
  siTurborepo,
  siTypescript,
  siUv,
  siVaadin,
  siVercel,
  siVite,
  siVitest,
  siZedindustries,
  siZod,
  siZsh,
} from "simple-icons";

import type { Tech, TechCategory } from "./types";

// ─── TypeScript ──────────────────────────────────────────────────────────────

const TYPESCRIPT: Tech = {
  id: "typescript",
  name: "TypeScript",
  mark: { path: siTypescript.path },
  description: "My main language, used across the whole stack.",
  href: "https://www.typescriptlang.org",
};

const REACT: Tech = {
  id: "react",
  name: "React",
  mark: { path: siReact.path },
  description: "UI layer for most of my projects.",
  href: "https://react.dev",
};

const NEXTJS: Tech = {
  id: "nextjs",
  name: "Next.js",
  mark: { path: siNextdotjs.path },
  description: "Fullstack React apps with the App Router.",
  href: "https://nextjs.org",
};

const ASTRO: Tech = {
  id: "astro",
  name: "Astro",
  mark: { path: siAstro.path },
  description: "Content-driven and static sites.",
  href: "https://astro.build",
};

const TAILWIND: Tech = {
  id: "tailwind",
  name: "Tailwind CSS",
  mark: { path: siTailwindcss.path },
  description: "Utility-first styling, paired with shadcn/ui.",
  href: "https://tailwindcss.com",
};

const SHADCN: Tech = {
  id: "shadcn",
  name: "shadcn/ui",
  mark: { path: siShadcnui.path },
  description: "Component primitives I own in my codebase.",
  href: "https://ui.shadcn.com",
};

const DRIZZLE: Tech = {
  id: "drizzle",
  name: "Drizzle ORM",
  mark: { path: siDrizzle.path },
  description: "Type-safe, SQL-first ORM for TypeScript.",
  href: "https://orm.drizzle.team",
};

const BETTER_AUTH: Tech = {
  id: "better-auth",
  name: "better-auth",
  mark: { path: siBetterauth.path },
  description: "Sessions, OAuth, JWT, 2FA and passkeys.",
  href: "https://www.better-auth.com",
};

const LUMOS: Tech = {
  id: "lumos",
  name: "Lumos Framework",
  mark: { initials: "Lu" },
  description: "shadcn-style component collection for Astro.",
};

const BASE_UI: Tech = {
  id: "base-ui",
  name: "Base UI",
  mark: { path: siBaseui.path },
  description: "Unstyled, accessible React components.",
  href: "https://base-ui.com",
};

const RADIX_UI: Tech = {
  id: "radix-ui",
  name: "Radix UI",
  mark: { path: siRadixui.path },
  description: "Unstyled, accessible React primitives.",
  href: "https://www.radix-ui.com",
};

const MOTION: Tech = {
  id: "motion",
  name: "Motion",
  mark: { path: siFramer.path },
  description: "Declarative animations for React.",
  href: "https://motion.dev",
};

const TANSTACK_QUERY: Tech = {
  id: "tanstack-query",
  name: "TanStack Query",
  mark: { path: siReactquery.path },
  description: "Async server state with caching and invalidation.",
  href: "https://tanstack.com/query",
};

const ZUSTAND: Tech = {
  id: "zustand",
  name: "Zustand",
  mark: { initials: "Zu" },
  description: "Small client state store with a minimal API.",
  href: "https://zustand.docs.pmnd.rs",
};

const REACT_HOOK_FORM: Tech = {
  id: "react-hook-form",
  name: "React Hook Form",
  mark: { path: siReacthookform.path },
  description: "Form state with minimal re-renders.",
  href: "https://react-hook-form.com",
};

const ZOD: Tech = {
  id: "zod",
  name: "Zod",
  mark: { path: siZod.path },
  description: "Schema validation that infers back into TypeScript.",
  href: "https://zod.dev",
};

const VITEST: Tech = {
  id: "vitest",
  name: "Vitest",
  mark: { path: siVitest.path },
  description: "Unit and integration tests.",
  href: "https://vitest.dev",
};

const PLAYWRIGHT: Tech = {
  id: "playwright",
  name: "Playwright",
  mark: { initials: "Pw" },
  description: "End-to-end browser tests.",
  href: "https://playwright.dev",
};

// ─── JS Tooling ──────────────────────────────────────────────────────────────

const PNPM: Tech = {
  id: "pnpm",
  name: "pnpm",
  mark: { path: siPnpm.path },
  description: "Default package manager.",
  href: "https://pnpm.io",
};

const NUB: Tech = {
  id: "nub",
  name: "Nub",
  mark: { initials: "Nu" },
  description: "TypeScript-first toolchain for Node.js.",
  href: "https://nubjs.com",
};

const TURBOREPO: Tech = {
  id: "turborepo",
  name: "Turborepo",
  mark: { path: siTurborepo.path },
  description: "Monorepo task running and caching.",
  href: "https://turborepo.com",
};

const VITE: Tech = {
  id: "vite",
  name: "Vite",
  mark: { path: siVite.path },
  description: "Dev server and bundler outside of Next.js.",
  href: "https://vite.dev",
};

const ESLINT: Tech = {
  id: "eslint",
  name: "ESLint",
  mark: { path: siEslint.path },
  description: "Linting, enforced in CI.",
  href: "https://eslint.org",
};

const PRETTIER: Tech = {
  id: "prettier",
  name: "Prettier",
  mark: { path: siPrettier.path },
  description: "Consistent code formatting.",
  href: "https://prettier.io",
};

const OXLINT: Tech = {
  id: "oxlint",
  name: "Oxlint",
  mark: { path: siOxc.path },
  description: "Rust-based linter for JavaScript and TypeScript.",
  href: "https://oxc.rs",
};

const OXFMT: Tech = {
  id: "oxfmt",
  name: "Oxfmt",
  mark: { path: siOxc.path },
  description: "Rust-based formatter for JavaScript and TypeScript.",
  href: "https://oxc.rs",
};

// ─── Go ──────────────────────────────────────────────────────────────────────

const GO: Tech = {
  id: "go",
  name: "Go",
  mark: { path: siGo.path },
  description: "Backend language when performance matters.",
  href: "https://go.dev",
};

const GIN: Tech = {
  id: "gin",
  name: "Gin",
  mark: { path: siGin.path },
  description: "HTTP framework for Go APIs.",
  href: "https://gin-gonic.com",
};

const NET_HTTP: Tech = {
  id: "net-http",
  name: "net/http",
  mark: { initials: "net" },
  description: "HTTP server and client from the Go standard library.",
  href: "https://pkg.go.dev/net/http",
};

const GORM: Tech = {
  id: "gorm",
  name: "GORM",
  mark: { initials: "orm" },
  description: "ORM for Go with migrations and relations.",
  href: "https://gorm.io",
};

// ─── Python ──────────────────────────────────────────────────────────────────

const PYTHON: Tech = {
  id: "python",
  name: "Python",
  mark: { path: siPython.path },
  description: "For when I need its ecosystem.",
  href: "https://www.python.org",
};

const FASTAPI: Tech = {
  id: "fastapi",
  name: "FastAPI",
  mark: { path: siFastapi.path },
  description: "Typed Python APIs.",
  href: "https://fastapi.tiangolo.com",
};

const PYDANTIC: Tech = {
  id: "pydantic",
  name: "Pydantic",
  mark: { path: siPydantic.path },
  description: "Data validation and settings from type hints.",
  href: "https://docs.pydantic.dev",
};

const UV: Tech = {
  id: "uv",
  name: "uv",
  mark: { path: siUv.path },
  description: "Package and project manager for Python.",
  href: "https://docs.astral.sh/uv",
};

const FLASK: Tech = {
  id: "flask",
  name: "Flask",
  mark: { path: siFlask.path },
  description: "Lightweight web framework.",
  href: "https://flask.palletsprojects.com",
};

const SQLALCHEMY: Tech = {
  id: "sqlalchemy",
  name: "SQLAlchemy",
  mark: { path: siSqlalchemy.path },
  description: "SQL toolkit and ORM.",
  href: "https://www.sqlalchemy.org",
};

const ALEMBIC: Tech = {
  id: "alembic",
  name: "Alembic",
  mark: { initials: "Al" },
  description: "Database migrations for SQLAlchemy.",
  href: "https://alembic.sqlalchemy.org",
};

const JINJA: Tech = {
  id: "jinja",
  name: "Jinja2",
  mark: { path: siJinja.path },
  description: "Server-rendered HTML templates.",
  href: "https://jinja.palletsprojects.com",
};

const HTTPX: Tech = {
  id: "httpx",
  name: "httpx",
  mark: { initials: "hx" },
  description: "Sync and async HTTP client.",
  href: "https://www.python-httpx.org",
};

const RUFF: Tech = {
  id: "ruff",
  name: "ruff",
  mark: { path: siRuff.path },
  description: "Linter and formatter.",
  href: "https://docs.astral.sh/ruff",
};

const PYTEST: Tech = {
  id: "pytest",
  name: "pytest",
  mark: { path: siPytest.path },
  description: "Test framework.",
  href: "https://docs.pytest.org",
};

const TY: Tech = {
  id: "ty",
  name: "ty",
  mark: { path: siAstral.path },
  description: "Type checker from Astral.",
  badge: "waiting for stable",
  href: "https://docs.astral.sh/ty",
};

// ─── AI ──────────────────────────────────────────────────────────────────────

const VERCEL_AI_SDK: Tech = {
  id: "vercel-ai-sdk",
  name: "Vercel AI SDK",
  mark: { path: siVercel.path },
  description: "AI features in TypeScript apps.",
  href: "https://ai-sdk.dev",
};

const PYDANTIC_AI: Tech = {
  id: "pydantic-ai",
  name: "Pydantic AI",
  mark: { path: siPydantic.path },
  description: "Typed agents and LLM workflows in Python.",
  href: "https://ai.pydantic.dev",
};

const LLMAAS: Tech = {
  id: "llmaas",
  name: "LLMaaS",
  mark: { initials: "AI" },
  description: "LLM as a Service: hosted model providers.",
};

// ─── Databases ───────────────────────────────────────────────────────────────

const POSTGRESQL: Tech = {
  id: "postgresql",
  name: "PostgreSQL",
  mark: { path: siPostgresql.path },
  description: "My default database.",
  href: "https://www.postgresql.org",
};

const SQL: Tech = {
  id: "sql",
  name: "SQL",
  mark: { initials: "SQL" },
  description: "Queries, schema design and migrations.",
};

// ─── DevOps & Hosting ────────────────────────────────────────────────────────

const DOCKER: Tech = {
  id: "docker",
  name: "Docker",
  mark: { path: siDocker.path },
  description: "Local dev and self-hosted deployments.",
  href: "https://www.docker.com",
};

const DOCKER_COMPOSE: Tech = {
  ...DOCKER,
  id: "docker-compose",
  name: "Docker + Docker Compose",
};

const GITHUB_ACTIONS: Tech = {
  id: "github-actions",
  name: "GitHub Actions",
  mark: { path: siGithubactions.path },
  description: "CI for linting, type checks and tests.",
  href: "https://github.com/features/actions",
};

const VERCEL: Tech = {
  id: "vercel",
  name: "Vercel",
  mark: { path: siVercel.path },
  description: "Primary hosting for web apps.",
  href: "https://vercel.com",
};

const HETZNER: Tech = {
  id: "hetzner",
  name: "Hetzner",
  mark: { path: siHetzner.path },
  description: "Self-hosted services via Docker.",
  href: "https://www.hetzner.com",
};

const CLOUDFLARE_PAGES: Tech = {
  id: "cloudflare-pages",
  name: "Cloudflare Pages",
  mark: { path: siCloudflarepages.path },
  description: "Static and edge hosting.",
  href: "https://pages.cloudflare.com",
};

const RAILWAY: Tech = {
  id: "railway",
  name: "Railway",
  mark: { path: siRailway.path },
  description: "Managed app and database hosting.",
  href: "https://railway.com",
};

// ─── Environment ─────────────────────────────────────────────────────────────

const GIT: Tech = {
  id: "git",
  name: "Git",
  mark: { path: siGit.path },
  description: "Version control.",
  href: "https://git-scm.com",
};

const VSCODE: Tech = {
  id: "vscode",
  name: "VS Code",
  mark: { initials: "VS" },
  description: "Code editor.",
  href: "https://code.visualstudio.com",
};

const ZED: Tech = {
  id: "zed",
  name: "Zed",
  mark: { path: siZedindustries.path },
  description: "Code editor.",
  href: "https://zed.dev",
};

const ZSH: Tech = {
  id: "zsh",
  name: "zsh",
  mark: { path: siZsh.path },
  description: "Shell, plus bash basics.",
  href: "https://www.zsh.org",
};

const SSH: Tech = {
  id: "ssh",
  name: "SSH",
  mark: { initials: "SSH" },
  description: "Remote access to servers.",
};

// ─── Java ────────────────────────────────────────────────────────────────────

const JAVA: Tech = {
  id: "java",
  name: "Java",
  mark: { path: siOpenjdk.path },
  description: "General-purpose, object-oriented language.",
  href: "https://dev.java",
};

const SPRING_BOOT: Tech = {
  id: "spring-boot",
  name: "Spring Boot",
  mark: { path: siSpringboot.path },
  description: "Java web apps and APIs.",
  href: "https://spring.io/projects/spring-boot",
};

const MAVEN: Tech = {
  id: "maven",
  name: "Maven",
  mark: { path: siApachemaven.path },
  description: "Build and dependency management.",
  href: "https://maven.apache.org",
};

const VAADIN: Tech = {
  id: "vaadin",
  name: "Vaadin",
  mark: { path: siVaadin.path },
  description: "Web UIs written in Java.",
  href: "https://vaadin.com",
};

const CHECKSTYLE: Tech = {
  id: "checkstyle",
  name: "Checkstyle",
  mark: { initials: "Cs" },
  description: "Code style checks.",
  href: "https://checkstyle.org",
};

// ─── Currently Learning ──────────────────────────────────────────────────────

const TANSTACK_START: Tech = {
  id: "tanstack-start",
  name: "TanStack Start",
  mark: { path: siTanstack.path },
  description: "Fullstack React framework.",
  href: "https://tanstack.com/start",
};

const CONVEX: Tech = {
  id: "convex",
  name: "Convex",
  mark: { path: siConvex.path },
  description: "Reactive backend and database.",
  href: "https://convex.dev",
};

const GSAP: Tech = {
  id: "gsap",
  name: "GSAP",
  mark: { path: siGsap.path },
  description: "Advanced web animation.",
  href: "https://gsap.com",
};

const FLUTTER: Tech = {
  id: "flutter",
  name: "Flutter",
  mark: { path: siFlutter.path },
  description: "Cross-platform mobile apps.",
  href: "https://flutter.dev",
};

// ─── Exports ─────────────────────────────────────────────────────────────────

export const TECH_STACK: readonly TechCategory[] = [
  {
    id: "typescript",
    label: "TypeScript",
    core: [TYPESCRIPT, REACT, NEXTJS, ASTRO, TAILWIND, SHADCN, DRIZZLE, BETTER_AUTH],
    more: [
      { label: "Frameworks", items: [LUMOS] },
      { label: "UI & Animation", items: [BASE_UI, RADIX_UI, MOTION] },
      { label: "State, Data & Forms", items: [TANSTACK_QUERY, ZUSTAND, REACT_HOOK_FORM, ZOD] },
      { label: "Testing", items: [VITEST, PLAYWRIGHT] },
    ],
  },
  {
    id: "js-tooling",
    label: "JS Tooling",
    core: [PNPM, NUB, TURBOREPO, VITE],
    more: [{ label: "Linting & Formatting", items: [ESLINT, PRETTIER, OXLINT, OXFMT] }],
  },
  {
    id: "go",
    label: "Go",
    caption: "Backends where performance matters.",
    core: [GO, GIN, NET_HTTP],
    more: [{ items: [GORM] }],
  },
  {
    id: "python",
    label: "Python",
    caption: "AI features, data work and small scripts.",
    core: [PYTHON, FASTAPI, PYDANTIC, UV],
    more: [
      { label: "Web & Data", items: [FLASK, SQLALCHEMY, ALEMBIC, JINJA, HTTPX] },
      { label: "Tooling & Testing", items: [RUFF, PYTEST, TY] },
    ],
  },
  {
    id: "ai",
    label: "AI",
    core: [VERCEL_AI_SDK, PYDANTIC_AI, LLMAAS],
  },
  {
    id: "databases",
    label: "Databases",
    core: [POSTGRESQL, SQL],
  },
  {
    id: "devops",
    label: "DevOps & Hosting",
    core: [DOCKER_COMPOSE, GITHUB_ACTIONS, VERCEL, HETZNER],
    more: [{ items: [CLOUDFLARE_PAGES, RAILWAY] }],
  },
  {
    id: "environment",
    label: "Environment",
    core: [GIT, VSCODE, ZED, ZSH],
    more: [{ items: [SSH] }],
  },
  {
    id: "java",
    label: "Java",
    caption: "Learned in depth at school and university.",
    core: [JAVA, SPRING_BOOT],
    more: [{ items: [MAVEN, VAADIN, CHECKSTYLE] }],
  },
] as const;

export const LEARNING: readonly Tech[] = [TANSTACK_START, CONVEX, GSAP, FLUTTER] as const;
