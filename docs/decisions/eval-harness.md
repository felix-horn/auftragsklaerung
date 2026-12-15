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
- extractEmail returns `{ output, usage }` and prints nothing (see Conventions).
