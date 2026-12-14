import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Which files are eval inputs: a change to one can move the result of an
// eval run or the gate's verdict, so CI runs the paid eval for it
// (evals/scripts/eval-needed.ts, step "Eval needed?" in .github/workflows/ci.yml).
//
// "Three kinds of eval input"
// 1. Every file under evals/:
//    the config, the golden set, the assertions, the gate and the baseline.
// 2. Every file the eval's root files import, directly or indirectly,
//    as the TypeScript compiler resolves them.
//    The root files are the files the compiler starts from (its rootNames),
//    listed in evals/eval-needed/tsconfig.eval-root-files.json:
//    the files promptfooconfig.yaml names, and scripts/eval-gate.ts.
//    Today the compiler adds src/1-extraction/extract.ts and
//    src/1-extraction/schema.ts. Nothing from stages 2 to 4: the eval runs
//    only the extraction (since Module 5.1; before, its urgency check also
//    ran src/2-message-urgency/message-urgency.ts).
// 3. The files that set versions and the CI run:
//    package.json, package-lock.json, tsconfig.json and the CI workflow.
//
// "Why the compiler and not a list of paths"
// A list kept by hand goes stale when an import is added.
// Until Module 5.1, the obvious list, evals/ and src/1-extraction/, missed
// src/2-message-urgency/message-urgency.ts, which the urgency check ran.
// The compiler follows the imports itself.
//
// "Comments count too"
// A change that only touches a comment in an eval input still runs the eval:
// telling comments from code would need a parser of its own.

/** Eval inputs of kind 3: they set the versions and the CI run. */
export const evalInputsTheCompilerDoesNotList = [
  "package.json",
  "package-lock.json",
  "tsconfig.json",
  ".github/workflows/ci.yml",
];

/**
 * Whether a file is an eval input.
 *
 * @param filePath The file, relative to the repo root, with forward slashes.
 * @param compilerFiles Every file the compiler loads for the eval's entry
 *   points, in the same form (listCompilerFiles).
 */
export function isEvalInput(
  filePath: string,
  compilerFiles: ReadonlySet<string>,
): boolean {
  return (
    filePath.startsWith("evals/") ||
    compilerFiles.has(filePath) ||
    evalInputsTheCompilerDoesNotList.includes(filePath)
  );
}

export type EvalDecision = {
  isEvalNeeded: boolean;
  // The changed files that are eval inputs, in the order given.
  changedEvalInputs: string[];
};

/**
 * Decides whether a push needs the eval: yes as soon as one changed file is
 * an eval input.
 */
export function decideWhetherEvalIsNeeded(input: {
  changedFiles: string[];
  compilerFiles: ReadonlySet<string>;
}): EvalDecision {
  const changedEvalInputs = input.changedFiles.filter((filePath) =>
    isEvalInput(filePath, input.compilerFiles),
  );
  return { isEvalNeeded: changedEvalInputs.length > 0, changedEvalInputs };
}

const repoRoot = fileURLToPath(new URL("../..", import.meta.url));

/**
 * Every repo file the TypeScript compiler loads for the eval's root files
 * (evals/eval-needed/tsconfig.eval-root-files.json), relative to the repo
 * root, with forward slashes; files in node_modules left out. Runs
 * `tsc -p evals/eval-needed/tsconfig.eval-root-files.json --listFilesOnly`:
 * no type check, under a second. Throws if tsc fails.
 */
export function listCompilerFiles(): Set<string> {
  const output = execFileSync(
    "npx",
    [
      "tsc",
      "-p",
      "evals/eval-needed/tsconfig.eval-root-files.json",
      "--listFilesOnly",
    ],
    { cwd: repoRoot, encoding: "utf8" },
  );
  return new Set(
    output
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line !== "" && !line.includes("/node_modules/"))
      .map((line) => path.relative(repoRoot, line).split(path.sep).join("/")),
  );
}
