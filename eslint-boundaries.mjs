import { existsSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const SRC = resolve(ROOT, "src");

/**
 * What each layer may import from, besides itself. Dependencies point one way:
 *
 *   pages → layouts → features → components / config / lib
 *
 * What runs on the server only, `server/` and the folder of that name in a
 * feature, is for pages and actions. Components build on each other in one
 * direction as well: `shared` is made of `ui`, and `site` does without both.
 *
 * Features may not import from each other either, which leaves the pages as
 * the place where they are composed.
 */
const COMPONENTS = ["components/site", "components/shared", "components/ui"];
const LAYERS = {
  pages: ["layouts", "features", "features/server", ...COMPONENTS, "config", "lib", "server"],
  actions: ["features", "features/server", "lib", "server"],
  middleware: ["server"],
  layouts: ["features", "components/site", "config", "lib", "styles"],
  features: [...COMPONENTS, "config", "lib", "assets"],
  "features/server": ["features", "config", "lib", "server"],
  "components/site": ["config", "lib", "assets"],
  "components/shared": ["components/ui", "config", "lib"],
  "components/ui": ["lib"],
  server: ["config", "lib"],
  config: ["lib"],
  lib: [],
};

/** Whoever may use what only works on the server. */
const SERVER_LAYERS = ["pages", "actions", "middleware", "server", "features/server"];
const SERVER_PACKAGES =
  /^(astro:env\/server|astro:middleware|node:.+|pg|drizzle-orm|better-auth(?!\/(client|react)))(\/|$)/;

/** Packages that are React, or bring it along. */
const REACT_PACKAGES =
  /^(react|react-dom|react-hook-form|sonner|@astrojs\/react|@base-ui\/react|@hugeicons\/react|better-auth\/react)(\/|$)/;

/** The layer of a file, and the feature it belongs to if there is one. */
function locate(path) {
  const [folder, second, third] = relative(SRC, path).split(sep);
  if (folder === "..") return null;
  if (folder === "components") return { layer: `components/${second}` };
  if (folder !== "features") return { layer: folder.replace(/\.[a-z]+$/, "") };
  return { layer: third === "server" ? "features/server" : "features", feature: second };
}

/** Where an import leads, however it is written. Packages lead nowhere. */
function follow(source, from) {
  if (source.startsWith("@/")) return resolve(SRC, source.slice(2));
  if (source.startsWith("/src/")) return resolve(ROOT, source.slice(1));
  return source.startsWith(".") ? resolve(dirname(from), source) : null;
}

/** Calls `check` with the address in every import and re-export, as long as it is written out. */
function forEachImport(check) {
  const visit = (node) => {
    const { source } = node;
    const isTemplate = source?.type === "TemplateLiteral" && source.expressions.length === 0;
    const address = isTemplate ? source.quasis[0].value.cooked : source?.value;
    if (typeof address === "string") check(node, address);
  };
  return {
    ImportDeclaration: visit,
    ImportExpression: visit,
    ExportNamedDeclaration: visit,
    ExportAllDeclaration: visit,
  };
}

/** Follows every import to the file it means, so `../../other` is no way around. */
export const boundaries = {
  meta: {
    type: "problem",
    schema: [],
    messages: {
      layer: "{{from}} must not import from {{to}}. Pass it in, or move it further down.",
      server: "{{address}} only works on the server, and {{from}} may end up in the browser.",
      feature:
        "Features must not import from each other. Compose them in a page, or move the shared part to src/components, src/config or src/lib.",
    },
  },
  create(context) {
    // The scripts in an Astro file are linted as files of their own, inside of it.
    const file = context.physicalFilename;
    const from = locate(file);
    const allowed = from && LAYERS[from.layer];
    if (!allowed) return {};

    return forEachImport((node, address) => {
      if (SERVER_PACKAGES.test(address) && !SERVER_LAYERS.includes(from.layer)) {
        context.report({ node, messageId: "server", data: { address, from: from.layer } });
        return;
      }
      const target = follow(address, file);
      const to = target && locate(target);
      if (!to) return;
      if (from.feature && to.feature && from.feature !== to.feature) {
        context.report({ node, messageId: "feature" });
      } else if (from.layer !== to.layer && !allowed.includes(to.layer)) {
        context.report({ node, messageId: "layer", data: { from: from.layer, to: to.layer } });
      }
    });
  },
};

/**
 * For what public pages load. `pnpm check:build` looks at the finished pages
 * and has the last word; this one tells right away, and where.
 */
export const noReact = {
  meta: {
    type: "problem",
    schema: [],
    messages: { react: "Public pages load this file, and they ship no React." },
  },
  create(context) {
    const file = context.physicalFilename;

    return forEachImport((node, address) => {
      const target = follow(address, file);
      const isComponent =
        target &&
        [target, `${target}.tsx`, resolve(target, "index.tsx")].some(
          (path) => path.endsWith(".tsx") && existsSync(path)
        );
      const isLogin = target?.replace(/\.ts$/, "") === resolve(SRC, "lib/auth/client");
      if (isComponent || isLogin || REACT_PACKAGES.test(address)) {
        context.report({ node, messageId: "react" });
      }
    });
  },
};
