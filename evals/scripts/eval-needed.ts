import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import {
  decideWhetherEvalIsNeeded,
  listCompilerFiles,
} from "../eval-needed/eval-needed.js";

// Decides whether a push needs the paid eval:
// the CI step "Eval needed?" in .github/workflows/ci.yml runs it.
// It compares the commit before the push with the pushed one;
// what counts as an eval input is in evals/eval-needed/eval-needed.ts.
// No API call.
// Usage: npm run eval:needed -- <commit before the push> <pushed commit>
// Exit code: 0 with a verdict either way.
// 1 when git or tsc fails: CI then fails rather than skip the eval
// without knowing.

const [baseCommit, headCommit] = process.argv.slice(2);
if (!baseCommit || !headCommit) {
  console.error(
    "Usage: npm run eval:needed -- <commit before the push> <pushed commit>",
  );
  process.exit(1);
}

// False for GitHub's forty zeros (the first push of a branch) and for a
// commit this clone doesn't have (after a force push).
function isCommitInThisClone(commit: string): boolean {
  if (/^0+$/.test(commit)) return false;
  try {
    execFileSync("git", ["cat-file", "-e", `${commit}^{commit}`], {
      stdio: "ignore",
    });
    return true;
  } catch {
    return false;
  }
}

// Prints the verdict and the deciding files. In CI, also hands the verdict
// to later steps: GitHub sets GITHUB_OUTPUT to a file, and every
// `name=value` line in it becomes `steps.<id>.outputs.name`.
function report(isEvalNeeded: boolean, lines: string[]): void {
  for (const line of lines) console.log(line);
  const outputFile = process.env.GITHUB_OUTPUT;
  if (outputFile) {
    appendFileSync(outputFile, `isEvalNeeded=${isEvalNeeded}\n`);
  }
}

if (!isCommitInThisClone(baseCommit)) {
  report(true, [
    `Eval needed: no earlier commit to compare with (${baseCommit}).`,
  ]);
} else {
  // --no-renames: a moved file shows its old and its new path.
  const changedFiles = execFileSync(
    "git",
    ["diff", "--name-only", "--no-renames", baseCommit, headCommit],
    { encoding: "utf8" },
  )
    .split("\n")
    .filter((line) => line !== "");
  const { isEvalNeeded, changedEvalInputs } = decideWhetherEvalIsNeeded({
    changedFiles,
    compilerFiles: listCompilerFiles(),
  });
  if (isEvalNeeded) {
    report(true, [
      `Eval needed: ${changedEvalInputs.length} of ${changedFiles.length} changed files are eval inputs:`,
      ...changedEvalInputs.map((filePath) => `  ${filePath}`),
    ]);
  } else {
    report(false, [
      `Eval not needed: ${changedFiles.length} changed ${changedFiles.length === 1 ? "file" : "files"}, none an eval input.`,
    ]);
  }
}
