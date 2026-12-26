# CI (Module 3.8)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

- .github/workflows/ci.yml, one job `checks` on ubuntu-latest, Node 24,
  `timeout-minutes: 10`. Triggers: push to any branch (`branches: ["**"]`, so tag
  pushes start no run), every Monday at 03:17 UTC on the newest commit of main
  (`schedule`, off the full hour because GitHub delays and may drop scheduled runs
  then), and the "Run workflow" button (`workflow_dispatch`).
- Steps, cheapest first (a failing step skips the rest): `npm ci`, "Eval
  needed?" (pushes only), generated code against contracts/, Prettier,
  `npx tsc --noEmit`, `npm test`, one eval run (`npm run eval -- -o
eval-result.json`, 42 API calls, about 20 US cents), upload of
  eval-result.json as an artifact (unzipped, kept 90 days, uploaded before the gate
  so a red run keeps it), `npm run eval:gate -- eval-result.json`.
- The key: repository secret `ANTHROPIC_API_KEY` (a separate Console key,
  github-actions-auftragsklaerung), set as `env:` on the eval step only, so the
  install scripts of `npm ci` never see it. GitHub masks it as `***`. This `env:`
  belongs to the CI workflow's step; the promptfoo config still never gets an `env:`
  block.
- Eval inputs (04.12.2026, Felix's request; Claude's design): on a push,
  the eval, its upload and the gate run only when the push changed an eval
  input; scheduled and manual runs always run them, so the weekly run is
  also the safety net. The free steps run on every push. An eval input is
  a file whose change can move an eval run or the gate's verdict: every
  file under evals/; every file the eval's root files import, as the
  compiler resolves them (`tsc -p
  evals/eval-needed/tsconfig.eval-root-files.json --listFilesOnly`: 13
  files with TypeScript 7.0.2 since 5.1, 14 before, under a second);
  package.json, package-lock.json, tsconfig.json and ci.yml. Logic in
  evals/eval-needed/eval-needed.ts, command evals/scripts/eval-needed.ts (`git diff
  --name-only --no-renames` between `github.event.before` and the pushed
  commit, so checkout has `fetch-depth: 0`); a base of forty zeros (a new
  branch) or one missing from the clone (a force push) runs the eval.
  Why the compiler, not a path list: a hand list goes stale when an import
  is added. Until 5.1 the obvious list, evals/ and src/1-extraction/, missed
  src/2-message-urgency/message-urgency.ts, which the eval's urgency check
  ran; since 5.1 the eval runs stage 1 only.
  Not a workflow-level `paths:` filter: it skips the free steps too.
  A comment-only change to an eval input still runs the eval: telling
  comments from code would need a parser. evals/eval-needed/eval-needed.test.ts (11
  tests) checks the decision with invented paths, that
  tsconfig.eval-root-files.json lists exactly the files promptfooconfig.yaml
  names plus scripts/eval-gate.ts, that the compiler's list reaches
  src/1-extraction/schema.ts through imports, and that it holds no file of
  stages 2 to 4 (Conventions, "Inside src/"). Until 5.1 the list reached
  stage 2, and a type import of the ERP contract added to
  message-urgency.ts, once, failed the test that kept src/3-erp/ out. A skipped eval leaves no artifact; the
  step log says why.
- One eval run per push that needs it, never ten: CI asks "did a check break that never broke
  before?", one run answers that. Whether a check got better or worse is still the
  ten-run comparison (Noise and comparing runs), by hand.
- The gate (evals/gate/gate.ts, logic; evals/scripts/eval-gate.ts, command): every wrong check
  of the eval run is looked up in evals/baseline/. Right in every baseline run →
  the run is red (exit 1); wrong in some or all baseline runs (the flaky and the
  known failures) → listed, never deciding. Per check, not a count: a count per
  email or per field lets a wobbling email that happens to be right hide a real
  break, and misses one email fixed while another breaks in the same field.
  ERRORs, more than one result per email, or emails/labels that differ from the
  baseline → no verdict (exit 2), never green. Since 5.1 the gate takes the
  check names from the stored results, so promptfooconfig.yaml is the only
  list, and a run graded with other checks than the baseline → no verdict too.
  evals/gate.test.ts pins the rules (8 tests, invented emails E-91/E-92); a
  mutation (rule line → `if (false)`) made the red test fail, and on
  09.12.2026 the new no-verdict test. A check graded differently under the
  same name is not caught: a change to the checks gets a new baseline in the
  same commit (evals/README.md).
- A red run is a reason to look, not proof (one failure in 11 results lands in the
  new run by chance 1 time in 11). After a push: the change is the first suspect,
  the gate prints `got …, expected …`. After a scheduled run with no new commit: run
  `npm run eval -- --repeat 10` (about 1 USD) and judge the check with the 3.7
  table (10/10 baseline: harmed at 6/10 or lower).
- evals/README.md (04.12.2026, Felix's request): the folder's tree, which
  checks are guarded and why a 9/10 check can't decide a CI run (Fisher's
  test applied to one run: 1 in 11 for a guarded check, 2 in 11 for a 9/10
  one), and which runs go into evals/baseline/ (green runs never; two files
  after a confirmed false alarm; replaced on adoption or a label change).
  Felix asked for the last part because he kept forgetting it. In the 4.8
  baseline, 8 of 10 runs had a wobbling check of E-08, E-12 or E-17 wrong
  (10 of 10 with E-14), counted from the export; in the 5.1 baseline, 7 of
  10 runs had one of its seven wobbling checks wrong.
- evals/baseline/ holds the exports of the current extraction stage; the gate adds
  them up, whatever the number of runs per file. After a red run on an unchanged
  extraction stage whose ten-run check shows no harm, add two files in one commit: the
  ten-run export and the red run's own eval-result.json (artifact on the run
  page; rename it, since every run's artifact has that name). The red run is
  the only evidence that the check can fail: a check failing about 1 time in 30
  comes back 10/10 in ten new runs about 70% of the time ((29/30)^10 ≈ 0.71),
  so with the ten-run file alone it would stay guarded (20/20) and the false
  alarm could repeat; with both it is 20/21. Checked with a constructed run
  (E-01 orderNumbers broken; 3.8, repeated 08.10.2026): red against the 3.7
  ten runs alone ("right in 10/10"), green with that run's own export added
  as a second file ("right in 10/11"). Green scheduled runs are not added: they
  contain no wrong guarded check, so they change no verdict; they count toward
  the false-alarm tally (Observed numbers (CI)) and stay on GitHub as artifacts
  for 90 days. When an experiment is adopted, its ten-run export replaces the
  folder's content in the same commit. After a label or email change, run the
  baseline again first. After a change to the checks, run the baseline
  again with them, in the same commit (5.1).
- Exports that leave evals/baseline/ move to evals/archive/ (16.12.2026,
  Felix's suggestion: 5.3 needed the 3.7 to 5.1 exports, which were in git
  history only). A folder next to baseline/, not inside it: the gate lists
  only the files directly in evals/baseline/, and a folder of its own keeps
  any later change to that listing from pulling in runs of an earlier
  prompt, which would unguard checks such as E-07 (wrong in every run of the
  prompt before 5.3).
- Notifications (Felix's decision, 3.8): GitHub email for failed runs only, set in
  GitHub → Settings → Notifications → System → Actions ("Email", "Only notify for
  failed workflows"). Scheduled runs notify whoever last changed the cron line.
- Nothing is blocked: commits go straight to main, a red run marks the commit and
  emails. Required status checks on pull requests would block, but add a branch
  and a pull request per step for one person; not set up.
- Repository is public (since November 2026, Module 4.7): GitHub's standard
  runners cost nothing in public repositories; a run takes about 1–2 minutes.
  GitHub disables scheduled runs after 60 days without repository activity;
  re-enable the CI workflow in the Actions tab. Run logs and the eval-result.json
  artifacts are public; neither holds the key (GitHub masks it as `***`, and
  promptfoo writes it into no results file, see Stack facts).
- Changing a prompt on a branch shows the gate at work without touching main
  (step 5 demo, see Observed numbers (CI)). A schema change on such a throwaway
  branch skips rewriting the request body reference; changes that stay never do.
- Weekly instead of nightly (26.12.2026, Claude's proposal, Felix's OK). The
  scheduled run's own job is to notice a change on Anthropic's side that comes
  without a commit; pushes are covered by their own runs. With 42 emails a run
  costs about 20 US cents, so about 6 US dollars a month every night, less than
  1 once a week. What it costs: such a change is noticed up to a week later.
  Nobody works with this system between pushes, so that does no harm here. In
  production, where emails are processed every day, nightly would be right.
