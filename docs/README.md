# docs/

Our specifications and the project's documentation. What a code folder holds is in that folder's `README.md`; what Claude Code follows is in `CLAUDE.md` and `.claude/rules/`, at the root.

| File | Answers | Changes when |
|---|---|---|
| `POLICY.md` | What is the right answer? The business rules R-01 to R-17, versioned (German). The golden labels and the policy cases are decided from it alone. | the policy owner changes a rule: `POLICY.md` first, with a version bump, then the code |
| `LABELLING.md` | How is that answer written down in the golden set, so that two annotators write the same thing? (German) | the policy owner settles a labelling question that `POLICY.md` leaves open |
| `success-criteria.md` | When is the system good enough? The errors that are never acceptable, the target, the limits for cost and time. | the policy owner changes a criterion, with date and reason; never to fit a result |
| `eval-driven-development.md` | How is an LLM feature specified, built, measured and fixed, step by step? 27 steps, general, with examples from this project, and a table of the artifacts they produce; Module 5.5 on follows them. | the process changes: a lesson that holds beyond one step |
| `GLOSSARY.md` | What does a word mean here? One meaning per word, and the wordings it replaced. | a term is added or renamed, in the same commit |
| `EXPLANATIONS.md` | Why is it built this way? Answers that take under a minute. | a question keeps coming back. Where it disagrees with `decisions/`, `decisions/` is right |
| `decisions/` | What was decided in an area, why, and what was rejected, in the order it happened. | a decision in that area is made or revisited |
| `measurements.md` | What did we measure: tokens, cost, eval runs, CI runs? The numbers in the root `README.md` come from here. | something is measured |
| `backlog.md` | What is still open: experiments not run yet, design questions left for a later module. | an item is added or settled |
| `request-body-reference.json` | What exactly goes to Anthropic for one extraction? | `npm run write:request-body-reference` writes it, never a person; read its `git diff` after a change to the system prompt, the schema or a `generateText` parameter |
| `second-annotator-3.3-prompt.md`, `second-annotator-3.3-answer.json`, `second-annotator-5.5-prompt.md`, `second-annotator-5.5-answer.json`, `second-annotator-5.5-answer-changed-emails.json`, `second-annotator-5.6-prompt.md`, `second-annotator-5.6-answer.json` | What the second annotator got and answered in Modules 3.3, 5.5 and 5.6 (German) | never: a record |
| `email-writer-5.6-prompt.md`, `email-writer-5.6-answer.txt.gz` | What Gemini got to write the 40 new emails of Module 5.6, and its whole answer (German). The answer is packed so that nobody reads it by accident: 20 of its emails are the reserve and stay unread (`decisions/golden-set.md`, New emails) | never: a record |

**`decisions/`, by area**

- Evals: `eval-harness.md`, `eval-assertions.md`, `eval-comparison.md`, `noise-and-comparing-runs.md`, `golden-set.md`, `ci.md`
- ERP: `ways-to-use-a-tool.md`, `erp-stage.md`, `erp-stage-rules.md`, `erp-client.md`, `erp-contract.md`, `mock-erp.md`
- Pipeline and code layout: `pipeline.md`, `prompt.md`, `model.md`, `urgency-after-the-lookup.md`, `src-layout.md`

Before you change a decision, read its area's file; the Claude Code rule of the area names it.
