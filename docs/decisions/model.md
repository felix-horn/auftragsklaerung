# Model and effort (Module 5.5)

Step 5 of docs/eval-driven-development.md: which model and effort the
extraction uses, which alternatives there were, and why. The limits come from
docs/success-criteria.md: 2 US cents per email on average, 95% of emails
within 30 seconds.

## Status

Since 26.12.2026: claude-sonnet-5-6 at its default effort, `medium`, because it
meets the success criteria on the 22 older emails and on 20 new ones (last
section but one). From 23.12. to 26.12.2026 claude-opus-5-6, chosen by comparison;
before that claude-sonnet-5, for which no reason was ever recorded.

## Candidates (prices of 22.12.2026, US dollars per million tokens)

| Model | Input | Output | Default effort | |
|---|---|---|---|---|
| claude-fable-5-2 | 8 | 40 | high | out: with the prompt of step 7 (about 3,000 input tokens per email), the input alone costs 2.4 US cents |
| claude-opus-5-6 | 4 | 20 | medium | chosen on 23.12.2026; the fallback since 26.12.2026 |
| claude-sonnet-5-6 | 2 | 10 | medium | candidate; chosen on 26.12.2026; same prices as claude-sonnet-5 |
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

## The result (23.12.2026)

Numbers: docs/measurements.md, 5.5.

| | Opus 5.6 | Sonnet 5.6 |
|---|---|---|
| Emails right in every field, per run | 22 of 22 in every run | 20 or 21, 20.3 on average |
| Errors that are never acceptable | none | none |
| Cost per email without caching | 1.54 US cents | 0.81 US cents |
| 95% of emails within | 4.2 seconds | 4.0 seconds |

- Limits: both are within them.
- Point 1 of the rule: no difference. Neither made such an error in the checks,
  and neither invented an action in the wordings of `requestedAction`.
- Point 2 decides: Opus 5.6 gets 1.7 emails more right per run, and the rule asks
  for at least one. Its worst run is better than Sonnet's best.
- Sonnet's two errors have one cause: it counts the reason of a request as a
  request of its own (R-04), in E-18 in all ten runs and in E-16 in seven. The
  prompt states the rule, so this is a generalization failure.

What it doesn't say: how either model does on new emails (measurements.md, 5.5).

## Sonnet 5.6 first from now on (rule fixed 26.12.2026, before any run)

Module 5.6. This is a practice project: money goes where it teaches something
(Felix, 26.12.2026). So the question is no longer which model is better, but
whether the cheaper one is good enough. Good enough means the success criteria,
without a comparison with Opus 5.6. Rule: Claude's call.

Sonnet 5.6 runs ten times on all 42 emails. Opus 5.6 doesn't run.

| Sonnet 5.6 | What happens |
|---|---|
| meets the criteria | It becomes the extraction's model, and its ten runs the baseline. Its errors are analysed and fixed all the same (steps 12 to 23) |
| misses one | The same, but only for now: if it still misses one after its errors are fixed, Opus 5.6 runs ten times and takes over if it meets them |

The criteria, all from success-criteria.md:

- on average at least 90% of the emails right in every field, on the 22 older
  emails (19.8) and on the 20 new ones (18) separately;
- no error that is never acceptable, not once in ten runs;
- at most 2 US cents per email without caching, 95% of emails within 30 seconds.

- What it saves: the ten runs of Opus 5.6 (about 2.30 US dollars), now and with
  every later baseline and experiment.
- What we don't learn: how Opus 5.6 does on the 20 new emails, so also not whether
  an error of Sonnet 5.6 comes from the model or from a hard email. Reading the
  error answers that well enough for the fix.
- In a company the comparison would stay. A clerk's minute costs 47 euro cents
  (success-criteria.md), Opus 5.6 about 0.7 US cents more per email. If a wrong
  extraction costs a minute, Opus 5.6 pays for itself once it gets 1 of about
  70 emails more right.

### The result (26.12.2026)

Numbers: docs/measurements.md, 5.6. Sonnet 5.6 meets every criterion.

| Criterion | 22 older emails | 20 new emails |
|---|---|---|
| Emails right in every field, on average | 20.6 (93.6%) | 18.2 (91.0%) |
| Errors that are never acceptable | none | none |
| Cost per email without caching (limit 2 US cents) | 0.85 | 1.10 |
| 95% of emails within (limit 30 seconds) | 4.0 seconds | 5.3 seconds |

- It is close on the new emails: 18 was the limit, and single runs had 17 to 19.
  Two emails cause nearly all of it, E-36 (wrong in every run) and E-37 (wrong in
  seven). And 20 emails are few: 18 of 20 fits a true rate between about 68% and
  99% (95% confidence).
- So Opus 5.6 stays the fallback, by the rule above.

To remember:

- Data retention, if the fallback is used: Opus 5.6 requires that Anthropic stores requests for 30 days,
  unless the organisation qualifies for zero data retention. Harmless with
  invented emails; with real customer data it belongs into the data protection
  review (Module 9).
- Step 27 tries a cheaper model again: Haiku 5.5.
