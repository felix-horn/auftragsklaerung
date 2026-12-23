import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { situations } from "./situations.js";

// Each situation ends with its source, in brackets: "(R-09, …)", "(Begriffe)",
// "(Kategorien)" or "(LABELLING, <field>)". The source must be a heading in
// POLICY.md or LABELLING.md, and the list must follow POLICY.md's order and
// then LABELLING.md's, so a typo in a rule ID, or a situation out of its
// rule's place, fails here.
const read = (file: string) =>
  readFileSync(new URL(`../../docs/${file}`, import.meta.url), "utf8");
// One text, POLICY.md first: a position in it is a place in the order.
const specification = read("POLICY.md") + read("LABELLING.md");

function headingOf(situation: string): string | undefined {
  const source = situation.match(/\(([^()]+)\)$/)?.[1] ?? "";
  if (source === "Begriffe" || source === "Kategorien") {
    return `\n## ${source}\n`;
  }
  const rule = source.match(/^R-\d{2}/)?.[0];
  if (rule) return `\n### ${rule} — `;
  const field = source.match(/^LABELLING, (\w+)$/)?.[1];
  // One heading can name two fields: "### `orderNumbers`, `customerNumbers`".
  if (field) return `\n### \`${field}\``;
  return undefined;
}

test("every situation names its source in brackets at the end", () => {
  const withoutSource = situations.filter((situation) => !headingOf(situation));
  expect(withoutSource).toEqual([]);
});

test("every source named is a heading in POLICY.md or LABELLING.md", () => {
  const unknown = situations.filter(
    (situation) => !specification.includes(headingOf(situation) ?? "missing"),
  );
  expect(unknown).toEqual([]);
});

test("Begriffe, Kategorien and every rule from R-01 to R-13 have a situation, the ERP stage's rules none", () => {
  const rules = Array.from(
    { length: 13 },
    (_, index) => `\n### R-${String(index + 1).padStart(2, "0")} — `,
  );
  const policyHeadings = new Set(
    situations
      .filter((situation) => !situation.includes("(LABELLING, "))
      .map((situation) => headingOf(situation)),
  );
  expect([...policyHeadings]).toEqual([
    "\n## Begriffe\n",
    "\n## Kategorien\n",
    ...rules,
  ]);
});

test("the situations follow POLICY.md's order, then LABELLING.md's", () => {
  const positions = situations.map((situation) =>
    specification.indexOf(headingOf(situation) ?? "missing"),
  );
  const sorted = [...positions].sort((first, second) => first - second);
  expect(positions).toEqual(sorted);
});

test("no situation is listed twice", () => {
  expect(new Set(situations).size).toBe(situations.length);
});
