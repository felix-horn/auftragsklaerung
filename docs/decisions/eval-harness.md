# Eval harness (Module 3.5)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.

- evals/eval/extraction-stage-provider.ts runs the extraction stage with the real
  extractEmail: the extractor and the code of its stage are under test, not the
  prompt in isolation (since 5.2; before, extract-email-provider.ts called
  extractEmail alone; see Pipeline). It reports token usage to promptfoo.
- Test cases come from evals/golden/cases.ts through evals/eval/golden-tests.ts (one per
  case: description = id, vars.email = email, metadata.labels = labels; see Eval
  assertions).
- The prompt template is `'{{email}}'`, a passthrough. With the echo provider, all
  22 emails were checked to arrive unchanged (Nunjucks autoescape is off).
- Separating question for a case without a valid extraction: does it say something
  about the extractor, or only about the environment?
  - Schema failure (`NoObjectGeneratedError`, or `NoOutputGeneratedError` when
    there is no answer text) is a result of the extractor: the provider passes the
    raw text on as output and evals/eval/assertions/schema-valid.ts fails the case. It
    counts as a failed case with every field wrong and is never excluded from the
    accuracy denominator; otherwise a model that breaks on the hardest emails
    scores better, because those cases drop out.
  - Every other error (key, network, rate limit, server) is returned as a promptfoo
    ERROR: not measured, re-run with `--filter-errors-only <eval id>`.
- extract.ts must not catch these two errors and return a fallback object.
  Letting the error propagate, or logging and rethrowing, is fine. Returning a
  default (empty arrays, `other`) is not: it turns a failure into a
  plausible-looking wrong answer.
- extractEmail returns `{ output, usage, thinkingSummary }` and prints nothing (see Conventions; `thinkingSummary` since 17.12.2026, Thinking summaries below).

## Thinking summaries (Module 5.4, 17.12.2026)

- extractEmail asks for `thinking: { type: "adaptive", display: "summarized" }`
  (providerOptions) and returns the summary as `thinkingSummary`; the promptfoo
  provider puts it into each result's metadata, so every export keeps it
  (`response.metadata.thinkingSummary`). Felix's question: why guess what the
  model did when its reasoning can be read?
- Why it was missing: on claude-sonnet-5 the API's default is
  `display: "omitted"`, thinking without its text. The request sent no
  `thinking` field, and extractEmail kept only the answer and the usage.
- What it is: a summary of the thinking, written by another model (Anthropic's
  docs, Thinking, Controlling thinking display), never the thinking itself.
  The thinking tokens are billed the same either way; the summaries make each
  request slower, not dearer.
- What it is for: choosing what a diagnosis run tests. A summary suggests
  which sentence an answer leaned on, but it doesn't prove it: it can leave
  out what moved the answer. The diagnosis run tests it, and the wording of a
  fix still comes from POLICY.md in general words, never from a summary.
- Measured before adoption: ten runs of the unchanged prompt with summaries
  on, no check harmed (docs/measurements.md, 5.4). The setting changed the
  extraction stage's request, so the export replaced the baseline.
- In production a summary of a customer email is customer data, handled like
  the email. processEmail ignores it for now; Module 8's trace viewer is
  where it would be shown.
- Rejected: a field in the answer for the model's reasoning. It would change
  the task the model does, and with it the answers the eval measures.
  `display: "updates"` (beta) is for progress between tool calls; the
  extractor calls none.
