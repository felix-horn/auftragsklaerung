# Model and effort (Module 5.5)

Step 5 of docs/eval-driven-development.md: which model and effort the
extraction uses, which alternatives there were, and why. The limits come from
docs/success-criteria.md: 2 US cents per email on average, 95% of emails
within 30 seconds.

## Status

Two candidates since 23.12.2026: Opus 5.6 and Sonnet 5.6. The choice is made in
step 10, by the rule below. Until then extractEmail stays on claude-sonnet-5,
for which no reason was ever recorded.

## Candidates (prices of 22.12.2026, US dollars per million tokens)

| Model | Input | Output | Default effort | |
|---|---|---|---|---|
| claude-fable-5-2 | 8 | 40 | high | out: with the prompt of step 7 (about 3,000 input tokens per email), the input alone costs 2.4 US cents |
| claude-opus-5-6 | 4 | 20 | medium | candidate |
| claude-sonnet-5-6 | 2 | 10 | medium | candidate; same prices as claude-sonnet-5 |
| claude-haiku-5-5 | 0.10 | 0.50 | medium | not now: the guide starts strong and economises in step 27, where this one is tried first |

Gemini is out: it is the second annotator, which has to come from another
model family than the model under test.

Effort: we send none, so both candidates run at their default, `medium`,
where Anthropic advises starting with both.

## The choice between the two (rule fixed 23.12.2026, before any run)

Felix's idea: don't choose from price and description now, but measure both in
step 10, ten runs each on the same system. By then step 7 has written every
rule of POLICY.md and LABELLING.md into the prompt, so a difference between the
two comes from the model and not from a missing rule. The winner's ten runs are
the baseline of step 11.

The rule. Sonnet 5.6 is chosen, because it costs half as much, unless Opus 5.6
is better in one of two ways:

1. **Errors that are never acceptable** (success-criteria.md): Opus 5.6 makes
   one in significantly fewer runs than Sonnet 5.6 (check by check, one-sided
   Fisher's exact test, α = 0.05).
2. **Emails right in every field:** Opus 5.6 gets on average at least one email
   more right per run. One of 22 emails is 4.5 percentage points, and the
   target is 90%.

Neither counts if Opus 5.6 makes a never-acceptable error in significantly more
runs than Sonnet 5.6. Then Felix decides, with both lists in front of him.

A model that exceeds a limit per email is out, whatever its results. The cost
limit is compared with the price without caching, because production may get
too few emails for the cache to pay (prompt.md, Prompt caching).

Expected cost, from the first two requests with the new prompt (Sonnet 5.6,
23.12.2026: about 3,070 input and 200 output tokens per email), if Opus 5.6
answers at the same length:

| | Per email without caching | Ten runs with caching |
|---|---|---|
| Opus 5.6 | 1.6 US cents | 1.20 US dollars |
| Sonnet 5.6 | 0.8 US cents | 0.60 US dollars |

Opus 5.6 stays within 2 US cents up to about 385 output tokens per email on
average, thinking included.

The runs, `EVAL_MODEL` naming the model (evals/README.md, `npm run eval`):

    EVAL_MODEL=claude-opus-5-6 npm run eval -- --repeat 10 -o eval-5.5-opus-5-6-repeat10.json
    EVAL_MODEL=claude-sonnet-5-6 npm run eval -- --repeat 10 -o eval-5.5-sonnet-5-6-repeat10.json

The winner's export goes to evals/baseline/, the other one to evals/archive/.
