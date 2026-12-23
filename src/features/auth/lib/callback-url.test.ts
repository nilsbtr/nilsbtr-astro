import { expect, it } from "vitest";

import { getSafeCallbackUrl } from "./callback-url";

it("accepts paths of this site", () => {
  expect(getSafeCallbackUrl("/dashboard/users?page=2#top")).toBe("/dashboard/users?page=2#top");
});

it.each([
  null,
  "",
  "dashboard",
  "https://evil.com",
  "//evil.com",
  "/\\evil.com",
  "/\t/evil.com",
  "javascript:alert(1)",
])("falls back for %j", (raw) => {
  expect(getSafeCallbackUrl(raw)).toBe("/");
});
