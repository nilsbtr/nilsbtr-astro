import { expect, it } from "vitest";

import { PROJECTS } from "./data";
import { describeProjects } from "./schema";

it("gives every project an address of its own", () => {
  const ids = PROJECTS.map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
  for (const id of ids) expect(id).toMatch(/^[a-z][a-z0-9-]*$/);
});

it("describes them to search engines in the same order, with full addresses", () => {
  const { itemListElement } = describeProjects(new URL("https://example.com"));
  expect(itemListElement.map(({ item }) => item.name)).toEqual(PROJECTS.map(({ name }) => name));
  expect(itemListElement.map(({ position }) => position)).toEqual(PROJECTS.map((_, i) => i + 1));
  for (const { item } of itemListElement) expect(item.url).toMatch(/^https:/);
});
