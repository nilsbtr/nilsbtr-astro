import { type ThemedToken, codeToTokensBase, createCssVariablesTheme } from "shiki";

import go from "@/assets/spring.go?raw";
import ts from "@/lib/spring.ts?raw";

/*
 * The code on the homepage is the code the homepage runs: `spring.ts` moves
 * the strings further down. Only the part worth reading is shown, from its
 * comment to the end of the function.
 */
function excerpt(source: string) {
  const lines = source.trim().split("\n");
  const start = lines.findIndex((line) => line.startsWith("//"));
  const end = lines.findIndex((line, index) => index > start && line === "}");
  return lines
    .slice(start, end + 1)
    .join("\n")
    .replaceAll("\t", "  ");
}

const theme = createCssVariablesTheme({ name: "site", variablePrefix: "--code-" });

type CodeToken = {
  text: string;
  color?: string;
  /**
   * On narrow screens the line wraps before this token; "in" also indents it.
   * A "comma" is only there when it does, as Go demands it then.
   */
  wrap?: "in" | "out" | "comma";
};
type CodeFile = { name: string; label: string; lines: CodeToken[][] };

/** Splits off surrounding spaces, so only the visible part of a token moves. */
function split({ content, color }: ThemedToken): CodeToken[] {
  return (content.match(/\s+|\w+|[^\s\w]+/g) ?? []).map((text) => ({ text, color }));
}

/** A signature may put its parameters on a line of their own. */
function markWraps(line: CodeToken[]) {
  const name = line.findIndex(({ text }) => /^step$/i.test(text));
  if (line[name + 1]?.text !== "(") return;
  line[name + 2].wrap = "in";
  const end = line.findIndex(({ text }, index) => index > name && text.startsWith(")"));
  line[end].wrap = "out";
  line.splice(end, 0, { text: ",", color: line[end].color, wrap: "comma" });
}

async function toFile(name: string, label: string, lang: "ts" | "go", source: string) {
  const tokens = await codeToTokensBase(excerpt(source), { lang, theme });
  const lines = tokens.map((line) => line.flatMap(split));
  lines.forEach(markWraps);
  return { name, label, lines } satisfies CodeFile;
}

export const files = await Promise.all([
  toFile("spring.ts", "TypeScript", "ts", ts),
  toFile("spring.go", "Go", "go", go),
]);
