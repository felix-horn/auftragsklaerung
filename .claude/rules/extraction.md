---
paths:
  - "src/1-extraction/**"
  - "src/scripts/write-request-body-reference.ts"
  - "docs/request-body-reference.json"
  - "docs/LABELLING.md"
---

# The extraction stage

The extraction stage (src/1-extraction/): the extractor, its prompt and
schema, the rules code decides there (R-09 Stufe 1, R-07), and the request
body reference. Moved from CLAUDE.md on 04.12.2026.

Read before changing:

- how a failed extraction reaches the eval and the pipeline, and why
  extractEmail never returns a fallback: docs/decisions/eval-harness.md
- where the prompt states what, and what it leaves out on purpose:
  docs/decisions/prompt.md
- which decisions of stage 1 code makes and which the model makes:
  docs/decisions/pipeline.md, Code or model
- the R-09 prefix rule (prefix-assignment.ts): docs/decisions/eval-comparison.md;
  why the extraction stage runs it after extractEmail, not inside it or in
  stage 2: docs/decisions/pipeline.md
- why the extraction stage calls no tool and looks nothing up:
  docs/decisions/erp-stage.md

## Conventions

- Use `messages`, never the `prompt` shorthand. "The prompt" as a term means the
  system prompt, the user message and the schema descriptions together — all three
  are sent to the model and all three can move a result.
- The system prompt is `DEFAULT_SYSTEM` in src/1-extraction/extract.ts. Do not inline it again;
  source indentation inside a template literal is sent over the wire.
- The prompt states every rule of POLICY.md and LABELLING.md that the model has
  to apply, each once: the system prompt what holds for every field and what each
  category covers, a field's description that field's rules. In general words,
  never text from a golden email or an example from POLICY.md or LABELLING.md.
  After a change to any of the three, check it rule by rule
  (docs/eval-driven-development.md, step 7; docs/decisions/prompt.md).
- After changing DEFAULT_SYSTEM, schema.ts, or any generateText parameter: run
  `npm run write:request-body-reference`, then
  `git diff docs/request-body-reference.json`. Commit the regenerated reference in
  the same commit as the change that moved it. An unexpected diff means stop.
- Code values live in two places that nothing links: the enums in
  src/1-extraction/schema.ts and the mapping tables in docs/LABELLING.md (section
  Zuordnung). After renaming an enum value, update LABELLING.md by hand.
  evals/golden/cases.ts needs no reminder: it imports the enums and fails to
  load on a stale value.

## Stack facts — verified, do not re-derive

- Structured output on Anthropic goes via `output_config.format.schema`. Not a
  synthetic tool, not `tools`/`tool_choice`. Verified in the request body as sent;
  see docs/request-body-reference.json.
- AI SDK 7 (`ai@7`, `@ai-sdk/anthropic@4`): `generateText` + `output: Output.object()`.
  No auto-retry on validation failure — failures throw `NoObjectGeneratedError`.
- Zod constraints beyond type and enum do not survive into the emitted JSON Schema.
  `.min()`/`.max()` are demoted to prose inside `description` (verified twice:
  `confidence` bounds, `intents` minItems). `.refine()` cannot be expressed at all.
  Only `type`, `enum`, `required` and `additionalProperties` are server-enforced.
  Everything else is a request to the model, caught by Zod on the return path. Check
  the request body reference before assuming otherwise.
- The model is claude-sonnet-5-6 since 26.12.2026 (docs/decisions/model.md;
  claude-opus-5-6 from 23.12., claude-sonnet-5 before). `EVAL_MODEL` measures another one.
- claude-opus-5-6 returns 400 for `temperature`, `top_p` or `top_k`; not tried on
  claude-sonnet-5-6. Never send them.
- Both run adaptive thinking at effort medium by default; we send no
  effort. There is no thinking budget and no off switch. Run-to-run variance is therefore irreducible by
  configuration: measure it with repeated runs, do not try to eliminate it.
  Measured in 3.7: see Noise and comparing runs.
- Both return their thinking without text unless asked. extractEmail asks for
  `"summarized"`: a summary written by another model, billed the same,
  slower. Read it to choose a diagnosis, never as proof
  (docs/decisions/eval-harness.md, Thinking summaries).
- Anthropic `output_tokens` already includes thinking tokens. Gemini's
  `thoughtsTokenCount` is additive on top of `candidatesTokenCount`. Do not sum them
  the same way.

## Commands

- `npm run write:request-body-reference` — one API call, writes the exact
  wire payload to docs/request-body-reference.json (then `git diff` it; see
  Conventions). For a look without keeping the result: run it, read the
  diff, `git checkout docs/request-body-reference.json`. Until 04.12.2026
  `npm run dump:reference`, with `npm run dump` for any other path through
  the variable DUMP_REQUEST_BODY_PATH, which extract.ts read. Now the path
  is a constant in src/scripts/write-request-body-reference.ts, which
  passes extractEmail a `fetch` that writes the body (Claude's
  recommendation, Felix's OK): pipeline code (everything outside
  src/scripts/) no longer reads an environment variable or writes files,
  so no setting can make it write customer emails to disk.
