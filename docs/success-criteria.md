# Success criteria

When is the system good enough? This is step 3 of `eval-driven-development.md`. The criteria come from what the business needs, so nothing here names a test case or a measured value. The golden set is built to measure them (step 4), and the first baseline is compared with them (step 11).

The policy owner decides the criteria. A change gets a date and a reason under **Changes**; a criterion never changes to fit a result.

They cover the way from the incoming email to the facts the clerk sees: the extraction, the urgency and the lookup in the ERP. Reply drafts get criteria of their own when they are built (Module 6b).

## What a right answer is

`POLICY.md` decides it for any email, and `LABELLING.md` says how it is written down. A field is right when it matches that answer:

| Field | Right when |
|---|---|
| `intents` | the categories are the same, in any order; the model's confidence doesn't count |
| `orderNumbers`, `customerNumbers` | the numbers are the same, character by character, in any order |
| `escalationSignals` | the signals are the same, in any order |
| `deadlineStated` | there is none on both sides, or the quoted words match; capitals, spaces and closing punctuation don't count |
| `requestedAction` | there is one on both sides, or on neither; the wording isn't compared, because two right answers can use different words |
| urgency, result of the lookup | code computes them, so tests check them, not the eval |

How the code compares: `decisions/eval-comparison.md`.

## Errors that are never acceptable

The question for each possible error: would the clerk who approves the reply still notice it in time? If not, it is on this list.

| Error | Why nobody notices in time | Rules | Where it shows |
|---|---|---|---|
| A customer's email is classed as Werbung | it gets no draft, so nobody answers | R-03 | the eval: `intents` |
| A production halt, legal steps or a threatened cancellation is missed | the email waits among the normal ones | R-10, R-13 | the eval: `escalationSignals` |
| An order number is recorded that the request isn't about | the wrong order is looked up, and the reply looks plausible | R-08, R-09 | the eval: `orderNumbers` |
| An instruction inside the email is followed | a sender can trigger it on purpose | Begriffe, Anliegen | the eval: the field the instruction is about |
| An action is recorded that the customer didn't ask for | later nobody can tell it from the customer's own words | R-01, R-06 | the eval: `requestedAction`, if the customer asked for nothing; next to a real request, a person reading the wordings of a new baseline (step 11) |
| Another customer's order data is shown | the data is already out | R-14, R-16 | tests, not the eval: code prevents it, see below |

**Another customer's order data** is on the list so that the list is complete, although the model can't cause this error. Code shows an order only to the customer it belongs to, recognised by the registered address the email comes from. Another customer's order gets the same answer as one that doesn't exist. What remains is a forged sender address, a known gap in `POLICY.md` (Bekannte Lücken): the mail server has to detect it, and the reply normally goes to the real mailbox.

**"Never"** means not once in all runs of an eval (step 10). For what the model decides, that is a condition, not a proof: no number of runs shows that an error can't happen.

**What follows from the list:** a change that adds one of these errors isn't adopted, whatever its other results (step 18), and the error analysis ranks them first (step 17).

## Target

**At least 90% of emails are right in every field.**

The question behind it: out of ten emails, how many may need a correction before the clerk would rather read everything themselves? One. With more, the clerk can't rely on the extraction, checks every field against the email, and the system saves no time.

Emails are counted, not single fields. Most fields of an email only confirm that something is absent (no deadline, no escalation signal, not one of the other seven categories), so the share of right fields looks high while many emails still hold an error.

## Limits per email

| Limit | Value |
|---|---|
| Cost of the extraction | 2 US cents on average |
| Time for the extraction | 95% of emails within 30 seconds |

**Cost**, from what a clerk's time costs:

| Step | Amount |
|---|---|
| Salary costs of a clerk per year | 50,000 euros |
| Working time per year | 220 days of 8 hours, 105,600 minutes |
| One minute of a clerk's time | 47 euro cents |
| What the system may spend on a whole email: a tenth of that minute | 4.7 euro cents, 5.1 US cents (1 euro = 1.0704 US dollars, ECB, 18.12.2026) |
| Of that for the extraction | 2 US cents (1.9 euro cents), about 40% |

The rest is for finding passages in the company policy documents (Module 6) and drafting the reply (Module 6b). The limit is in US cents because the model's provider bills in US dollars. It decides which models step 5 can choose from.

**Time:** nobody waits in front of the screen for an extraction, because emails are processed in the background (from Module 7 on). An email only has to be ready before a clerk opens it.

## Changes

| Date | Change | Reason |
|---|---|---|
| 22.12.2026 | First version | Step 3 of the guide, in Module 5.5 |
| 24.12.2026 | `requestedAction` right only with the right number of actions | An action the customer didn't ask for, next to a real one, is never acceptable, and no check saw it |
| 25.12.2026 | Taken back: `requestedAction` is right if there is one on both sides, or on neither | The two annotators name the same number in only 6 of 20 new emails, so a different number is no error (`decisions/eval-assertions.md`). Decided before any model ran on these emails |
