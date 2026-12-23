/** @type {import("prettier").Config} */
export default {
  printWidth: 100,
  trailingComma: "es5",
  overrides: [
    { files: "*.astro", options: { parser: "astro" } },
    { files: "*.md", options: { proseWrap: "preserve" } },
  ],
  importOrder: [
    "^react(-dom)?$",
    "^astro(:.*|/.*)?$",
    "<THIRD_PARTY_MODULES>",
    "^@/(.*)$",
    "^[./]",
  ],
  importOrderSeparation: true,
  importOrderSortSpecifiers: true,
  plugins: [
    "@trivago/prettier-plugin-sort-imports",
    "prettier-plugin-astro",
    "prettier-plugin-tailwindcss",
  ],
  tailwindStylesheet: "./src/styles/account.css",
};
