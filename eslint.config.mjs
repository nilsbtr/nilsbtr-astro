import prettier from "eslint-config-prettier/flat";
import astro from "eslint-plugin-astro";
import reactHooks from "eslint-plugin-react-hooks";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

import { boundaries, noReact } from "./eslint-boundaries.mjs";

export default defineConfig([
  globalIgnores([".astro/**", ".vercel/**", "dist/**", "src/env.d.ts"]),
  tseslint.configs.recommended,
  astro.configs.recommended,
  { files: ["**/*.tsx"], ...reactHooks.configs.flat.recommended },
  {
    rules: {
      // An unused parameter that starts with an underscore is there on purpose.
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
    },
  },
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  {
    files: ["src/**"],
    plugins: { site: { rules: { boundaries, "no-react": noReact } } },
    rules: { "site/boundaries": "error" },
  },
  {
    // What public pages are made of, and with it whatever is new.
    files: [
      "src/pages/**",
      "src/layouts/**",
      "src/components/site/**",
      "src/features/**",
      "src/config/**",
      "src/lib/**/*.ts",
    ],
    ignores: [
      // Behind the login everything may use React.
      "src/pages/{dashboard,invite}/**",
      "src/pages/{login,profile,signup}.astro",
      "src/features/{admin,auth,profile}/**",
      "src/lib/auth/client.ts",
      // The privacy policy is written with it, but only its HTML leaves the build.
      "src/pages/{datenschutz,privacy}.astro",
      "src/features/legal/{Legal.astro,components/**,content/**,types.ts}",
    ],
    rules: { "site/no-react": "error" },
  },
  prettier,
]);
