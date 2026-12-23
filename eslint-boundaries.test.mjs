import { RuleTester } from "eslint";
import { fileURLToPath } from "node:url";
import { describe, it } from "vitest";

import { boundaries, noReact } from "./eslint-boundaries.mjs";

RuleTester.describe = describe;
RuleTester.it = it;

const file = (path) => fileURLToPath(new URL(`./src/${path}`, import.meta.url));

new RuleTester().run("boundaries", boundaries, {
  valid: [
    { filename: file("pages/stack.js"), code: 'import "@/features/stack/data";' },
    { filename: file("features/home/x.js"), code: 'import "../../lib/theme";' },
    { filename: file("features/home/scripts/x.js"), code: 'import "../scenes";' },
    {
      filename: file("features/admin/server/x.js"),
      code: 'import "../types"; import "@/server/db";',
    },
    { filename: file("components/shared/x.js"), code: 'import "../ui/button";' },
    { filename: file("features/home/x.js"), code: 'import "gsap"; import "astro:assets";' },
    { filename: file("lib/auth/x.js"), code: 'import "better-auth/react";' },
    { filename: file("features/admin/server/x.js"), code: 'import "drizzle-orm";' },
    { filename: fileURLToPath(new URL("./x.mjs", import.meta.url)), code: 'import "./src/lib/x";' },
  ],
  invalid: [
    ["features/home/x.js", 'import "@/features/stack/data";', "feature"],
    ["features/home/x.js", 'import "../stack/data";', "feature"],
    ["features/home/scripts/x.js", 'import "../../stack/data";', "feature"],
    ["features/home/x.js", 'import("../stack/data");', "feature"],
    ["features/home/x.js", 'export * from "../stack/data";', "feature"],
    ["features/home/x.js", 'export { a } from "@/layouts/Site.astro";', "layer"],
    ["features/home/x.js", 'import "/src/features/stack/data";', "feature"],
    ["features/home/x.js", "import(`../stack/data`);", "feature"],
    ["lib/x.js", 'import "../components/ui/button";', "layer"],
    ["lib/x.js", 'import "@/middleware";', "layer"],
    ["components/site/x.js", 'import "@/server/auth";', "layer"],
    ["components/ui/x.js", 'import "../shared/surface";', "layer"],
    ["components/site/x.js", 'import "../ui/button";', "layer"],
    ["features/admin/components/x.js", 'import "@/server/db";', "layer"],
    ["features/admin/components/x.js", 'import "../server/users";', "layer"],
    ["features/admin/components/x.js", 'import "drizzle-orm/pg-core";', "server"],
    ["config/x.js", 'import "astro:env/server";', "server"],
    ["lib/x.js", 'import "node:fs";', "server"],
    ["lib/auth/x.js", 'import "better-auth/api";', "server"],
  ].map(([path, code, messageId]) => ({ filename: file(path), code, errors: [{ messageId }] })),
});

new RuleTester().run("no-react", noReact, {
  valid: ['import "gsap";', 'import "@/lib/theme";', 'import "../../lib/motion/math";'].map(
    (code) => ({
      filename: file("features/home/x.js"),
      code,
    })
  ),
  invalid: [
    'import "react";',
    'import("react-dom/client");',
    'import "@/components/shared/surface";',
    'import "../../components/ui/button";',
    'import("@/lib/router");',
    'import "@/lib/auth/client";',
    'import "@/lib/auth/client.ts";',
    'import "@/lib/router.tsx";',
  ].map((code) => ({
    filename: file("features/home/x.js"),
    code,
    errors: [{ messageId: "react" }],
  })),
});
