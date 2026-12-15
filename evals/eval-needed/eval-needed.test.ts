import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { decideWhetherEvalIsNeeded, listCompilerFiles } from "./eval-needed.js";

// Which pushes need the eval (eval-needed.ts). Part 1 uses invented compiler
// lists; part 2 runs on this repo's own files. No API call.

const compilerFiles = new Set([
  "evals/eval/extraction-stage-provider.ts",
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

test("tsconfig.eval-root-files.json lists exactly the eval's root files", () => {
  // Every file promptfooconfig.yaml names (file://<path>, a `:function`
  // suffix dropped), and the gate, which `npm run eval:gate` starts.
  // The config's paths are relative to eval/, the tsconfig's to this
  // folder, so both sides are compared as full URLs.
  const promptfooConfigUrl = new URL(
    "../eval/promptfooconfig.yaml",
    import.meta.url,
  );
  const promptfooConfig = readFileSync(promptfooConfigUrl, "utf8");
  const rootFiles = new Set([
    ...[...promptfooConfig.matchAll(/file:\/\/([^\s:"']+)/g)].map(
      (match) => new URL(match[1], promptfooConfigUrl).href,
    ),
    new URL("../scripts/eval-gate.ts", import.meta.url).href,
  ]);
  const rootFilesConfigUrl = new URL(
    "./tsconfig.eval-root-files.json",
    import.meta.url,
  );
  const rootFilesConfig = JSON.parse(
    readFileSync(rootFilesConfigUrl, "utf8"),
  ) as { files: string[] };
  expect(
    new Set(
      rootFilesConfig.files.map(
        (file) => new URL(file, rootFilesConfigUrl).href,
      ),
    ),
    "a root file is missing from evals/eval-needed/tsconfig.eval-root-files.json, or it lists a file the eval doesn't start",
  ).toEqual(rootFiles);
});

test("the compiler's list follows the eval's imports into src/", () => {
  const files = listCompilerFiles();
  expect(files.has("src/1-extraction/extract.ts")).toBe(true);
  // Reached only through imports: extract.ts and field-checks.ts import it.
  expect(files.has("src/1-extraction/schema.ts")).toBe(true);
  expect(files.has("src/scripts/process-golden-email.ts")).toBe(false);
});

test("stages 2 to 4 are no eval inputs", () => {
  // The eval runs only stage 1, the extraction (since Module 5.1; before,
  // its urgency check also ran stage 2). If an eval file or stage 1 imported
  // a later stage, every change there would run the paid eval for nothing.
  const files = listCompilerFiles();
  expect(
    [...files].filter((filePath) => /^src\/[234]-/.test(filePath)),
    "files of stages 2 to 4 reached the eval's imports",
  ).toEqual([]);
});
