import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { decideWhetherEvalIsNeeded, listCompilerFiles } from "./eval-inputs.js";

// Which pushes need the eval (eval-inputs.ts). Part 1 uses invented compiler
// lists; part 2 runs on this repo's own files. No API call.

const compilerFiles = new Set([
  "evals/providers/extract-email.ts",
  "src/1-extraction/extract.ts",
  "src/2-message-urgency/message-urgency.ts",
]);

test("a push that changes only docs needs no eval", () => {
  expect(
    decideWhetherEvalIsNeeded({
      changedFiles: ["CLAUDE.md", "docs/EXPLANATIONS.md", "src/README.md"],
      compilerFiles,
    }),
  ).toEqual({ isEvalNeeded: false, changedEvalInputs: [] });
});

test("a file the eval imports needs the eval, also outside src/1-extraction/", () => {
  expect(
    decideWhetherEvalIsNeeded({
      changedFiles: ["README.md", "src/2-message-urgency/message-urgency.ts"],
      compilerFiles,
    }),
  ).toEqual({
    isEvalNeeded: true,
    changedEvalInputs: ["src/2-message-urgency/message-urgency.ts"],
  });
});

test("any file under evals/ needs the eval, imported or not", () => {
  expect(
    decideWhetherEvalIsNeeded({
      changedFiles: ["evals/baseline/eval-9.9-repeat10.json"],
      compilerFiles,
    }).isEvalNeeded,
  ).toBe(true);
});

test.for([
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  ".github/workflows/ci.yml",
])("%s needs the eval: it sets versions or the CI run", (filePath) => {
  expect(
    decideWhetherEvalIsNeeded({ changedFiles: [filePath], compilerFiles })
      .isEvalNeeded,
  ).toBe(true);
});

test("code the eval doesn't import needs no eval", () => {
  expect(
    decideWhetherEvalIsNeeded({
      changedFiles: [
        "src/scripts/process-golden-email.ts",
        "src/3-erp/erp-client.ts",
        "tests/component/policy-acceptance-cases.ts",
      ],
      compilerFiles,
    }).isEvalNeeded,
  ).toBe(false);
});

// Part 2: this repo.

test("tsconfig.eval-inputs.json lists exactly the eval's entry points", () => {
  // Every file promptfooconfig.yaml names (file://<path>, a `:function`
  // suffix dropped), and the gate, which `npm run eval:gate` starts.
  const promptfooConfig = readFileSync(
    new URL("./promptfooconfig.yaml", import.meta.url),
    "utf8",
  );
  const entryPoints = new Set([
    ...[...promptfooConfig.matchAll(/file:\/\/([^\s:"']+)/g)].map(
      (match) => match[1],
    ),
    "gate-cli.ts",
  ]);
  const evalInputsConfig = JSON.parse(
    readFileSync(
      new URL("./tsconfig.eval-inputs.json", import.meta.url),
      "utf8",
    ),
  ) as { files: string[] };
  expect(
    new Set(evalInputsConfig.files),
    "an entry point is missing from evals/tsconfig.eval-inputs.json, or it lists a file the eval doesn't start",
  ).toEqual(entryPoints);
});

test("the compiler's list follows the eval's imports into src/", () => {
  const files = listCompilerFiles();
  expect(files.has("src/1-extraction/extract.ts")).toBe(true);
  expect(files.has("src/2-message-urgency/message-urgency.ts")).toBe(true);
  expect(files.has("src/scripts/process-golden-email.ts")).toBe(false);
});

test("the urgency after the lookup and the ERP stage are no eval inputs", () => {
  // The eval runs only stage 2, the urgency of the message.
  // If src/2-message-urgency/message-urgency.ts imported stage 4 or anything in src/3-erp/,
  // every change there would run the paid eval for nothing.
  const files = listCompilerFiles();
  expect(files.has("src/4-urgency-after-lookup/urgency-after-lookup.ts")).toBe(
    false,
  );
  expect(
    [...files].filter((filePath) => filePath.startsWith("src/3-erp/")),
    "src/3-erp/ files reached the eval's imports",
  ).toEqual([]);
});
