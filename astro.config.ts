import { defineConfig, envField, fontProviders, passthroughImageService } from "astro/config";

import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import vercel from "@astrojs/vercel";
import tailwindcss from "@tailwindcss/vite";

const site = process.env.PUBLIC_SITE_URL ?? "https://nilsbtr.de";

/** Pages that exist but are not meant to be found through search. */
const UNLISTED = ["/login", "/signup", "/profile", "/dashboard", "/invite"];

export default defineConfig({
  site,
  trailingSlash: "never",
  // Public pages are prerendered; account pages opt out with `prerender = false`.
  output: "static",
  adapter: vercel({ staticHeaders: true }),
  session: false,
  prefetch: { prefetchAll: true, defaultStrategy: "hover" },
  build: { inlineStylesheets: "always" },
  // The few pictures are saved in the size they are shown in. Leaves the image library out of the server function.
  image: { service: passthroughImageService() },
  integrations: [
    react(),
    sitemap({
      filter: (page) => !UNLISTED.some((path) => new URL(page).pathname.startsWith(path)),
    }),
  ],
  fonts: [
    {
      provider: fontProviders.local(),
      name: "Site Sans",
      cssVariable: "--font-site-sans",
      fallbacks: ["system-ui", "sans-serif"],
      options: {
        variants: [
          { src: ["./src/assets/fonts/site-sans.woff2"], weight: "300 800", style: "normal" },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: "Site Mono",
      cssVariable: "--font-site-mono",
      fallbacks: ["ui-monospace", "monospace"],
      options: {
        variants: [
          { src: ["./src/assets/fonts/site-mono.woff2"], weight: "400 500", style: "normal" },
        ],
      },
    },
    // The apps on the projects page keep their own typefaces. Only that page loads them.
    ...[
      { name: "Quicksand", variable: "--font-lift-display", files: { "700": "lift-display" } },
      {
        name: "Nunito Sans",
        variable: "--font-lift-body",
        files: { "500": "lift-body-500", "700": "lift-body-700" },
      },
      { name: "Source Serif 4", variable: "--font-editor-serif", files: { "650": "editor-serif" } },
      { name: "Inter", variable: "--font-editor-sans", files: { "400 600": "editor-sans" } },
    ].map(({ name, variable, files }) => ({
      provider: fontProviders.local(),
      name,
      cssVariable: variable,
      fallbacks: ["sans-serif"],
      options: {
        variants: Object.entries(files).map(([weight, file]) => ({
          src: [`./src/assets/fonts/${file}.woff2`] as [string],
          weight,
          style: "normal" as const,
        })) as never,
      },
    })),
  ],
  env: {
    schema: {
      PUBLIC_SITE_URL: envField.string({ context: "client", access: "public", optional: true }),
      BETTER_AUTH_SECRET: envField.string({ context: "server", access: "secret" }),
      DATABASE_URL: envField.string({ context: "server", access: "secret" }),
      LEGAL_NAME: envField.string({ context: "server", access: "secret", optional: true }),
      LEGAL_EMAIL: envField.string({ context: "server", access: "secret", optional: true }),
      LEGAL_PHONE: envField.string({ context: "server", access: "secret", optional: true }),
    },
  },
  vite: {
    plugins: [tailwindcss()],
    // Bundled, so the server function carries the icons in use instead of thousands.
    ssr: { noExternal: ["@hugeicons/core-free-icons", "@hugeicons/react", "simple-icons"] },
    // Found up front, so the dev server doesn't reload while it discovers them.
    optimizeDeps: {
      include: [
        "animejs/animation",
        "animejs/easings/spring",
        "animejs/text",
        "animejs/timeline",
        "animejs/utils",
        "gsap",
        "gsap/DrawSVGPlugin",
        "gsap/ScrollTrigger",
      ],
    },
  },
});
