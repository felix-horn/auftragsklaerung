# The prompt (Module 5.5)

Step 7 of docs/eval-driven-development.md: the system prompt and the schema
descriptions, written new from POLICY.md v1.12, then v1.13, and LABELLING.md on
23.12.2026.
The old prompt left rules out and contradicted one: several intents only for
requests "that would be handled by different people", while POLICY.md says one
team writes one reply.

## Where the prompt states what

- The system prompt (`DEFAULT_SYSTEM`, src/1-extraction/extract.ts): what holds
  for every field (who writes, instructions inside the email, R-01, R-02) and
  what each category covers (Kategorien, R-03, R-05).
- A field's description (src/1-extraction/schema.ts): that field's rules and
  its convention in LABELLING.md.
- The categories stand in the system prompt although only `intents` uses their
  codes: together with the rules for counting requests, the eight definitions
  would make one description of about 2,700 characters. Nothing has been measured for or
  against either place.
- The language is English, as before. German words appear where the customer's
  own word decides (R-09 Stufe 2) or introduces a date (R-12).

## What it leaves out on purpose

- The prefix decides the list of a number (R-09 Stufe 1) and Werbung has no
  requested action (R-07): code applies both (pipeline.md, Code or model).
- The urgency (R-13) and everything after the lookup (R-14 to R-17): code.
- Examples. Not from a golden email, because the eval would then measure
  whether the model recognises it, and not from POLICY.md or LABELLING.md.
  Invented ones are a means for later, if a rule alone isn't enough (step 22).
- The known gaps of POLICY.md, such as mail from our own suppliers: the prompt
  doesn't decide what POLICY.md leaves open.

## The check rule by rule (23.12.2026)

Every rule from Begriffe to R-12 and every convention of LABELLING.md has its
sentence, or is on the list above. Four places changed in the approved draft:

- `complaint`: a refund demanded without saying whether anything was delivered
  (new in POLICY.md v1.12).
- `spam`: "not what the sender says about itself" instead of "not how familiar
  the sender seems". R-03 names a sender who says it already supplies companies
  in our industry; the old words didn't cover that.
- `intents`: each request belongs to exactly one category (Begriffe, Anliegen).
  It was missing.
- `requestedAction`: every action the customer asks for, also one that is no
  request of its own (R-06, new in v1.13). Without it, `document_request`'s "it
  belongs to that request" could be read as a reason to leave the action out.

24.12.2026 (Module 5.6): LABELLING.md got three conventions on what counts as
one action (golden-set.md), so `requestedAction` states them: what can be dealt
with on its own is an action of its own; the same request about several
orders, invoices or articles stays one; a request that adds nothing to what is
already asked for is none, unless it is all the customer asks for. Written
before the new emails of 5.6 exist, so none of them could shape it. Not
measured yet: the next baseline does that. (26.12.2026: measured, the empty
actions of 5.5 are gone; measurements.md, 5.6 baseline.)

25.12.2026: LABELLING.md keeps only the third convention; the first two served
the count of actions, which is no check any more (eval-assertions.md). The
prompt still states all three, because it stays frozen until the new emails
have run. They contradict no label. The first two go with the next change.

## Prompt caching (23.12.2026)

The system prompt and the schema are the same in every request, so extractEmail
marks the end of the system prompt with `cacheControl`. Anthropic keeps that
part for five minutes after its last use, and reading it again costs a
twentieth of the normal input price of both candidate models. The answer stays the same (Anthropic's
docs, Prompt caching).

- Measured, because the docs don't say whether the schema is cached too: it is.
  2,931 of about 3,070 input tokens came from the cache; the rest is the email
  (docs/measurements.md, 5.5).
- What it saves: ten runs of Opus 5.6 cost about 1.20 US dollars instead of
  3.60, of Sonnet 5.6 about 0.60 instead of 1.80 (decisions/model.md).
- What it can cost: writing the cache is a quarter dearer than normal input. If
  emails arrive more than five minutes apart, every request writes and none
  reads. Then caching is switched off in production; decided when the real
  volume is known.
- The provider passes the tokens read and written on, so every export shows
  them (`response.tokenUsage.completionDetails`).
