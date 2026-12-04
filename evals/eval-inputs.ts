import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Which files are eval inputs: a change to one can move the result of an
// eval run or the gate's verdict, so CI runs the paid eval for it
// (evals/eval-needed-cli.ts, step "Eval needed?" in .github/workflows/ci.yml).
//
// "Three kinds of eval input"
// 1. Every file under evals/:
//    the config, the golden set, the assertions, the gate and the baseline.
// 2. Every file the eval's entry points import, directly or indirectly,
//    as the TypeScript compiler resolves them.
//    The entry points are listed in evals/tsconfig.eval-inputs.json:
//    the files promptfooconfig.yaml names, and gate-cli.ts.
//    Today the compiler adds src/1-extraction/extract.ts, src/1-extraction/schema.ts
//    and src/2-message-urgency/message-urgency.ts (the eval runs it for its urgency check).
//    Nothing from src/3-erp/: the urgency after the lookup, which reads
//    the ERP stage's types, is in a file of its own that the eval doesn't
//    import (src/4-urgency-after-lookup/urgency-after-lookup.ts).
// 3. The files that set versions and the CI run:
//    package.json, package-lock.json, tsconfig.json and the CI workflow.
//
// "Why the compiler and not a list of paths"
// A list kept by hand goes stale when an import is added.
// The obvious list, evals/ and src/1-extraction/, already misses
// src/2-message-urgency/message-urgency.ts.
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

const repoRoot = fileURLToPath(new URL("..", import.meta.url));

/**
 * Every repo file the TypeScript compiler loads for the eval's entry points
 * (evals/tsconfig.eval-inputs.json), relative to the repo root, with forward
 * slashes; files in node_modules left out. Runs
 * `tsc -p evals/tsconfig.eval-inputs.json --listFilesOnly`: no type check,
 * under a second. Throws if tsc fails.
 */
export function listCompilerFiles(): Set<string> {
  const output = execFileSync(
    "npx",
    ["tsc", "-p", "evals/tsconfig.eval-inputs.json", "--listFilesOnly"],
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
