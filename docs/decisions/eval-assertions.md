# Eval assertions (Module 3.6)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

- Labels travel as test metadata (`metadata.labels`, generated from cases.ts at
  load time). promptfoo stores them with every result, so a stored run shows what
  it was graded against. Assertions read `context.test.metadata`;
  `context.metadata` is the provider response's metadata. The provider class gets
  the test case too but reads only the prompt: no label reaches the model.
- evals/assertions/fields.ts: one named export per labelled field, loaded as
  `file://assertions/fields.ts:<field>`, each with `metric: <field>`. schema-valid.ts
  stays, with `metric: schemaValid`. A case passes only if all eight pass.
- Shared wrapper `fieldAssertion`: missing labels throw (ERROR: harness problem);
  an output that is not a valid extraction returns a failed result with reason
  `no valid extraction` in every field, never a throw (a throw removes the case
  from every metric's count). Pinned by evals/assertions/fields.test.ts (25 tests,
  no API).
- A misspelt export name in the config (`fields.ts:intent`) is not caught by tsc;
  every case becomes an ERROR.
- Per-field accuracy = namedScores ÷ namedScoresCount (export JSON) or read in the
  view. Report it only from a run with 0 ERRORs; after an ERROR repeat the whole
  run instead of combining two evals. The same holds for a repeated eval.
- 22 cases: one miss moves a field's accuracy (and the case pass rate) by about
  4.5 points. Quote every number with that.
- Rule coverage: which situations each email exercises, and the situations no
  email has yet: Golden set coverage, `npm run golden:coverage`.
- The urgency check (`urgency` in fields.ts) grades no field of the model's
  answer: it passes the answer through stage 2, `deriveMessageUrgency`
  (R-13), and compares the result with the urgency label, the urgency of
  the message before the ERP lookup. No API call. The rule reads only the
  escalation signals and whether a deadline is stated, and
  message-urgency.test.ts
  checks it on all 22 labels, so the check fails only when
  `escalationSignals` or `deadlineStated` fails too. Today it is the only
  guarded check on E-08's deadline: E-08's `deadlineStated` is 8/10 on the
  wording, while a dropped deadline turns its urgency from medium to low
  (no signal). On E-12 it guards nothing (high from `legal_threat` with or
  without a deadline). To be replaced by a deadline-presence check in
  Module 5 (Deferred design questions, first entry).
