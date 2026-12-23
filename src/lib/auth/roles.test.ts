import { expect, it } from "vitest";

import { ADMIN_ROLE, USER_ROLE, hasRole } from "./roles";

it("finds a role among several, and only as a whole word", () => {
  expect(hasRole("user, admin", ADMIN_ROLE)).toBe(true);
  expect(hasRole("administrator", ADMIN_ROLE)).toBe(false);
  expect(hasRole("admin", USER_ROLE)).toBe(false);
  expect(hasRole(null, USER_ROLE)).toBe(false);
});
