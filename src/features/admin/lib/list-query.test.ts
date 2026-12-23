import { describe, expect, it } from "vitest";

import {
  USER_LIST_DEFAULTS,
  getListHref,
  getPageCount,
  hasUserFilters,
  parseUserListQuery,
} from "./list-query";

const href = (query: Partial<typeof USER_LIST_DEFAULTS>) =>
  getListHref("/dashboard/users", { ...USER_LIST_DEFAULTS, ...query }, USER_LIST_DEFAULTS);

describe("the state of a list in its address", () => {
  it("leaves out what is the default anyway", () => {
    expect(href({})).toBe("/dashboard/users");
    expect(href({ q: "jane doe", page: 2 })).toBe("/dashboard/users?q=jane+doe&page=2");
  });

  it("survives the way there and back", () => {
    const query = { ...USER_LIST_DEFAULTS, q: "ü&=", role: "admin", dir: "asc", page: 3 } as const;
    const { searchParams } = new URL(href(query), "https://example.com");
    expect(parseUserListQuery(Object.fromEntries(searchParams))).toEqual(query);
  });

  it("falls back field by field for a link that is broken", () => {
    expect(
      parseUserListQuery({ role: "king", page: "-1", sort: ["email", "name"], status: "banned" })
    ).toEqual({ ...USER_LIST_DEFAULTS, sort: "email", status: "banned" });
  });
});

it("knows which part of a query narrows the list", () => {
  expect(hasUserFilters({ ...USER_LIST_DEFAULTS, sort: "name", page: 4 })).toBe(false);
  expect(hasUserFilters({ ...USER_LIST_DEFAULTS, status: "banned" })).toBe(true);
});

it("gives an empty list one page", () => {
  expect([0, 1, 20, 21].map(getPageCount)).toEqual([1, 1, 1, 2]);
});
