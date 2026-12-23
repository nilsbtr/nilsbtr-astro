import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** What `astro:env` offers in the tests. Nothing here leads to a real database. */
const ENV = {
  BETTER_AUTH_SECRET: "only-for-the-tests-never-used-to-sign-anything",
  DATABASE_URL: "postgresql://nobody@localhost:1/none",
  PUBLIC_SITE_URL: "http://localhost:4321",
};

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  plugins: [
    {
      name: "test-env",
      resolveId: (id) => (id.startsWith("astro:env/") ? "\0test-env" : undefined),
      load: (id) =>
        id === "\0test-env"
          ? Object.entries(ENV)
              .map(([key, value]) => `export const ${key} = ${JSON.stringify(value)};`)
              .join("\n")
          : undefined,
    },
  ],
  test: { include: ["src/**/*.test.ts", "*.test.mjs"] },
});
