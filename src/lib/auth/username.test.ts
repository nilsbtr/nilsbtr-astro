import { expect, it } from "vitest";

import { isValidUsername, sanitizeUsername } from "./username";

it.each(["jane", "a1b", "a".repeat(20)])("accepts %s", (username) => {
  expect(isValidUsername(username)).toBe(true);
});

it.each(["", "ab", "1jane", "Jane", "jane.doe", "jané", "a".repeat(21)])(
  "refuses %j",
  (username) => {
    expect(isValidUsername(username)).toBe(false);
  }
);

it("turns what people type into something that is allowed", () => {
  expect(sanitizeUsername("Jane Doe")).toBe("janedoe");
  expect(sanitizeUsername("42 Is_The-Answer!")).toBe("istheanswer");
});
