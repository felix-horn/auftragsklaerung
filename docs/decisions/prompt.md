# The prompt (Module 5.5)

Step 7 of docs/eval-driven-development.md: the system prompt and the schema
descriptions, written new from POLICY.md v1.12 and LABELLING.md on 23.12.2026.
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
sentence, or is on the list above. Three places changed in the approved draft:

- `complaint`: a refund demanded without saying whether anything was delivered
  (new in POLICY.md v1.12).
- `spam`: "not what the sender says about itself" instead of "not how familiar
  the sender seems". R-03 names a sender who says it already supplies companies
  in our industry; the old words didn't cover that.
- `intents`: each request belongs to exactly one category (Begriffe, Anliegen).
  It was missing.
