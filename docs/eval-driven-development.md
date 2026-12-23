# Eval-driven development, step by step

As of 22.12.2026. A process for any LLM feature whose answers can be checked, written in Module 5.4 from what this project learned and from published practice. From Module 5.5 on, this repository follows it, starting at step 3.

## How to use this guide

Twenty-seven steps take an LLM feature from a written specification to a prompt that implements it, a measurement that shows what changed, and a way to fix failures without breaking something else. Follow them in order; steps 12 to 23 repeat after every adopted change.

The examples come from an email-triage extractor: German customer emails in; intents, order and customer numbers, requested action and deadline out. Five terms are used throughout:

- **Golden set:** all test cases together. Other guides call it a test set, an eval set or a golden dataset.
- **Test case:** one input with its right answers, checked by people.
- **Check:** one field of one test case, compared with its expected value.
- **Run:** one pass of the whole golden set through the system.
- **Prompt:** everything the model receives besides the input: the system prompt and the output schema with its field names, allowed values and field descriptions.

## The artifacts

The steps leave behind things that stay: documents, data, code. Each one answers one question, and later steps look the answer up there instead of working it out again. In the steps, a line starting with **Artifact** marks where each one is made.

| Artifact | Step | The question it answers | Example of what it says | In this repository |
| --- | --- | --- | --- | --- |
| POLICY | 1 | What does the business want for a given input? | A delivery date the customer asks for is not a deadline (R-12). | [docs/POLICY.md][policy] |
| LABELLING | 2 | How is that decision written down, and which rules decide each field? | A deadline is quoted together with the word that introduces it. | [docs/LABELLING.md][labelling] |
| Success criteria | 3 | When is the system good enough? | Never acceptable: a customer's email treated as advertising. | [docs/success-criteria.md][criteria] |
| Golden set | 4 | What is the right answer for these inputs, and which situations do they cover? | An email with the expected value of every field, and the situations it exercises. | [evals/golden/cases.ts][golden-set], [evals/golden/situations.ts][situations] |
| Decisions | 5, 6 | Which model and effort, what does code decide instead of the model, and why? | Urgency: code, because it follows from facts already extracted. | [docs/decisions/][decisions]; code or model: [pipeline.md][code-or-model] |
| Prompt | 7 | What does the model get told? | The description of the field `deadlineStated`. | [src/1-extraction/extract.ts][prompt] (system prompt), [schema.ts][schema] (field descriptions) |
| Harness | 9 | How does the system answer the golden set today? | One command, one export with every answer and every check. | [evals/README.md][harness], `npm run eval` |
| Baseline | 11 | What did the system get right before this change? | `deadlineStated` of one email: right in 7 of 10 runs. | [evals/baseline/][baseline] |
| Measurements | 14, 20 | Which causes do the failures have, and what did each change do? | "A reason counted as a request of its own": 2 emails. | [docs/measurements.md][measurements] |
| CI gate | 24 | Did this push break something that always worked? | A guarded check failed: the build is red. | [evals/gate/gate.ts][gate], [.github/workflows/ci.yml][ci] |

Not there yet: the failure taxonomy (step 14). The model decision (step 5) has two candidates and is made in step 10: [decisions/model.md](decisions/model.md).

**Where the list comes from.** Published guides recommend success criteria, test cases with right answers, a baseline and an eval on every change ([Anthropic][anthropic-guide], [Anthropic on agents][anthropic-agents], [OpenAI][openai-guide]), and a taxonomy of errors ([OpenAI on error analysis][openai-article]). None of them asks for a POLICY and a LABELLING by name. They are this project's way to make sure that two experts who label an email separately arrive at the same answer, which Anthropic's article on agents expects of a good test case. The decisions are ordinary engineering documentation.

**Before adding another one,** ask which question it answers that nothing on this list does. If one does, extend that one.

## Specify before writing any prompt

Write down what a right answer is before anything produces answers; the prompt comes after these four steps, never before.

1. **Write the business specification ([POLICY][policy]).** The domain owner writes, in business language and independent of any [prompt][prompt], every rule that decides a value: each category with what it includes and what it excludes, each rule with a stable ID, a version number, and a list of known gaps.
   - **Artifact:** POLICY, a document owned by the domain owner.
   - Write each rule so that two people who read only this document decide every case the same way. Test it on a colleague before going on.
   - Keep examples in it invented, never taken from test cases.
   - Example: "A fact that only gives the reason for another request is not a request of its own" is a rule; "the email about part 7745-B has one intent" is not.
2. **Write the labelling guide ([LABELLING][labelling]).** It says how a decision already made under [POLICY][policy] is written down, so that two annotators who agree on the business decision also write the same value. It contains no business rules and no solution for any test case.
   - **Artifact:** LABELLING, a document of its own next to POLICY. It has the four kinds of content below; only some of them reach the [prompt][prompt] later (step 7).
   - **Names:** the field names and code values the system uses for each POLICY term (Reklamation → `complaint`). These become the schema's names; the meaning of each comes from POLICY. A code value is a name, not a definition.
   - **The rules behind each field:** a table of every field and the POLICY rules that decide it. A failed check leads through this table to its rules (step 16).
   - **Conventions per field:** how a value is written: a set or a list, each value once, the exact extent (a deadline is the time together with the word that introduces it, without the verb), numbers exactly as written without surrounding words, the language and form of free text. These go into the prompt, because the eval compares exactly this form.
   - **The annotators' procedure:** the order of labelling, what to do after 30 seconds of doubt, label metadata (policy version, notes), fields the model never produces (a value computed in code), and the table of which question belongs where. These stay out of the prompt.
3. **Define the [success criteria][criteria].** They say when the system is good enough, from what the business needs. Nothing has been built or run yet, so they name no test case, no number of cases and no measured value.
   - **Artifact:** the success criteria, a document of its own. The domain owner decides its content.
   - **Correctness:** [POLICY][policy] plus [LABELLING][labelling] decide what a right answer is for any input. The expected outputs of the test cases are not the criteria; they are the criteria applied to concrete inputs.
   - **How each field is compared:** exactly, as a set, or only whether a value is present.
   - **Errors that are never acceptable:** each one described as the business would (another customer's data shown, a wrong order looked up). Ask of each possible error: would the person who works with the answer still notice it in time? If not, it belongs here.
   - **Target:** the share of inputs that must be right in every field, as a percentage, from how much correcting the business accepts ("nine in ten emails need no correction"). Not the share of single checks: most of them only confirm that something is absent, so that share looks high while many inputs still hold an error.
   - **Limits:** cost and time per input, from what handling one input is worth and how long anyone waits for the answer.
   - **Where the numbers come from:** an earlier system, how often people get it wrong, an industry benchmark, or else the domain owner's judgement of what is needed. Never from a first run of the new system: a target taken from there only describes what the system already does.
   - Published guides put the criteria before the [golden set][golden-set] too ([Anthropic][anthropic-guide], [OpenAI][openai-guide]). They differ on the numbers: Anthropic makes them part of the criteria, OpenAI's examples set them after the data is collected. This guide sets the percentage here and translates it into a number of test cases in step 4.
4. **Build the [golden set][golden-set].** Collect realistic inputs, then label them from [POLICY][policy] and [LABELLING][labelling] alone. The order is always criteria, then inputs, then expected outputs.
   - **Artifact:** the golden set, with a [list of the situations][situations] it covers.
   - **Made to measure the criteria:** every error that is never acceptable needs cases in which it could happen. The percentage of step 3 becomes a count here: with 20 inputs, one input is five percentage points, so "at least 90 %" means at least 18 of 20.
   - **Coverage:** each rule should be tested by several cases, and each case should cover several rules; typical inputs sit next to nasty ones. A list ([situations.ts][situations]) names every situation that a POLICY rule or a LABELLING convention describes, and each case in [cases.ts][golden-set] has an array, `exercises`, of the situations it covers. A situation without a case is a gap. The script `npm run golden:coverage` finds these gaps: it compares the `exercises` of all cases with the list.
   - **The prompt adds no situations.** The golden set tests the [prompt][prompt], so the situations come only from the documents that decide the right answer. A situation taken from the prompt could never show that the prompt forgot a rule.
   - **Independence:** the [prompt][prompt] never influences a label. A second annotator, a person or a model from another family, labels the same inputs from the same two documents. Their agreement before reconciliation measures how clearly POLICY decides; resolve every difference against POLICY, and where POLICY doesn't decide, amend it first, with a new version.
   - Each case records the POLICY version it was checked against.

## Build the first version

The first version implements the whole specification at once, on a strong model, with every fixed rule in code; it is the system the first baseline measures.

5. **Choose the model and effort: start strong.** Use the most capable model the [cost limit][criteria] of step 3 allows for the experiments, with its default settings, thinking included. The first question is whether the task can be done at all; cost comes later (step 27). Settle the model before fine-tuning wording (step 20): wording tuned on one model carries over poorly to another, so a later model switch means a new [baseline][baseline] and a new error analysis.
   - **Artifact:** an entry in the [decisions][decisions]: which model and effort, which alternatives, and why.
   - **Two serious candidates:** name both here, fix the rule that chooses between them, and measure both in step 10. With the whole specification in the prompt, a difference comes from the model and not from a missing rule, and the winner's ten runs are the [baseline][baseline].
6. **Decide, per decision, whether code or the model makes it.** Ask: can a fixed rule decide every case [POLICY][policy] covers, from the form of the text or from facts already extracted? If yes, code decides, and the rule stays out of the [prompt][prompt]. The model extracts facts; code decides what follows from them.
   - **Artifact:** a table in the [decisions][decisions], [code or model][code-or-model], one row per decision.
   - Example: sorting numbers by their prefix ("A-" order, "K-" customer) is code. So is the urgency computed from the deadline and the escalation signals. Whether a sentence is a request or the reason for one needs reading: the model.
7. **Write the prompt from [POLICY][policy] and [LABELLING][labelling], as a whole.**
   - **Artifact:** the prompt.
   - The [system prompt][prompt] holds what applies to every field: the task, who writes in, the definition of every category.
   - Each field's [description][schema] holds that field's rules and its LABELLING convention (step 2).
   - State each rule once, in one place, in general words. Never use test-case text or the specification's examples; if you add examples, invent them and treat them as a deliberate choice (step 22).
   - Contradict nothing in POLICY, and leave nothing to the model's choice that POLICY or LABELLING decides. A choice left open is where later changes tip the answer.
   - **Check it rule by rule before it runs:** for every POLICY rule and LABELLING convention, find the sentence that states it, or say that code applies it or that it isn't the model's. A rule without a place is a gap. Repeat this whenever POLICY, LABELLING or the prompt changes. It is a check, not a document to maintain: each field's rules stand in its own description, so the place is easy to find later.
8. **Store the model's reasoning.** Ask the API for the model's thinking, or a summary of it, and keep it next to every answer. A wrong check shows what the model answered; the reasoning shows what it weighed. It is evidence, not proof: it can leave out what really moved the answer.
9. **Build the [harness][harness].** One command runs every test case and compares each check with its expected value. Every run is exported with the answers, the reasoning and the token counts. Then decide where the eval reads the answer:
   - **Artifact:** the harness, the code and configuration behind that one command.
   - **Who produces a value decides between eval and test.** Whatever the model can change is measured by the eval; a value that code alone produces gets ordinary unit tests. Whether a value has an expected label decides nothing.
   - **So the eval reads the answer after code that changes the model's answer, and before code that computes something new from it.** Example: sorting the model's numbers into order and customer numbers by prefix changes the model's answer, so the eval runs that code and compares the sorted lists. Urgency computed from the deadline and the escalation signals is a new value: unit tests cover it, and the eval stops before it.
   - Every code-decided rule (step 6) also gets unit tests of its own, which don't need the model.

## Measure

Measure how much the answers vary on their own, then read the failures before acting on any number.

10. **Measure the noise.** Run the unchanged system ten times. The model gives different answers to the same input, so the totals move between runs with nothing changed (in the example: 145 to 148 of 154 field comparisons). Two consequences:
    - Never compare single runs.
    - A comparison is ten runs against ten runs, judged check by check with a fixed statistical test (one-sided Fisher's exact test, α = 0.05). Count what it means before trusting it: against 0 right in 10, a change counts as better only from 4 right in 10. The same holds for two candidate models (step 5): run each ten times, and choose by the rule fixed there.
11. **Make the [baseline][baseline].** Those ten runs are the baseline.
    - **Artifact:** the baseline, the stored export of those ten runs. It sorts every check into one of three groups:
    - **Guarded:** right in every run. A single later run can judge it.
    - **Wobbling:** right in some runs. Only a new set of ten runs can judge it.
    - **Always wrong:** the failures to work on.
    - **Then compare it with the [success criteria][criteria]** (step 3): which errors that are never acceptable occur, and how far away is the target? This is the first time a measured value stands next to a criterion. The gap is the work ahead; the criteria don't move to fit the result. If a criterion turns out to be wrong, the domain owner changes it, with date and reason.
12. **Read the outputs before the numbers.** For every failed check, read the answer and the model's reasoning, and write one line saying what went wrong. Don't change anything yet. Together with steps 13 to 23 this is what "test a preliminary prompt against the test cases and refine it" means.
    - Example note: "listed the return label as a separate `other` intent, because it isn't among the document types the [prompt][prompt] names."
13. **Expect the criteria to drift.** You need criteria to judge answers, but judging answers is also how you find out what the criteria should be: reading failures shows cases [POLICY][policy] doesn't decide, or decides in a way the domain owner doesn't want. Then:
    - The domain owner amends POLICY, with a new version, and the cases the rule touches are labelled again. The list of situations (step 4) changes in the same commit.
    - A label never changes to match what the model answered; it changes only because POLICY changed.
    - Example: during labelling it was unclear whether a request for a return label is a document request of its own. POLICY got a sentence saying such a document belongs to the request it comes with (version 1.3).

## Sort every failure

Group the failures by cause, then decide for each group whether the prompt failed to say what the specification says, or the model fails although the prompt says it.

14. **Build the failure taxonomy.** The taxonomy is the list of failure categories, made from the notes of step 12:
    - **Artifact:** the failure taxonomy, a table of causes with their counts, in the [measurements][measurements].
    - Group notes that share a cause, and give each group a name that states the cause, not the field.
    - Count the failures in each category, across all ten runs.
    - Example categories: "a reason counted as a request of its own" (two emails, 10 of 10 runs each); "a document that comes with another request counted separately"; "deadline quoted without the word that introduces it"; "action recorded although the sender only reports facts".
15. **Name the kind of each category.** There are two:
    - **Specification failure:** the [prompt][prompt] doesn't say what [POLICY][policy] or [LABELLING][labelling] decides, says it ambiguously, or contradicts it. The fix is to write the rule into the prompt. Example: the deadline came without "bis" because the prompt said "quoted verbatim" but not how much to quote, while LABELLING says the time together with the word that introduces it. Another: the prompt said to list several intents only for "requests that would be handled by different people", while POLICY says one team writes one reply.
    - **Generalization failure:** the prompt states the rule clearly, and the model still gets some inputs wrong. The fix needs stronger means (step 22). Example: once the prompt says a reason is not a request of its own, the model still lists the reason as a complaint in, say, 2 of 10 runs.
16. **Start from the failed field, not by rereading [POLICY][policy].** A long POLICY can't be searched by reading it each time:
    1. Look the field up in [LABELLING][labelling]'s table of fields and rules (step 2): which rules decide it? For a category, that includes its definition in POLICY. Then read the field's convention in LABELLING.
    2. Find each of them in the prompt: in the field's [description][schema], or in the [system prompt][prompt] if it holds for every field. One that isn't there is a specification failure, found.
    3. Read that prompt text with only the test input in front of you, not POLICY. Would a new colleague with only this text write the expected value? If not, or if two readings are possible, it is a specification failure.
    4. Search the rest of the prompt for the same term or concept. A second statement elsewhere that pulls the other way is a contradiction: a specification failure.
    5. Read the reasoning. A model that hunts for a rule ("isn't among the listed types", "no category fits a refund") points to a missing or narrow definition.
    6. If neither POLICY nor LABELLING decides the case, the gap is upstream: step 13, not the prompt.
    7. Only if the rule is stated clearly, once, without contradiction, and the answer still varies or is wrong, is it a generalization failure.
    8. In doubt, treat it as a specification failure: making a rule explicit is cheap, and whatever still fails afterwards is a generalization failure for certain.
17. **Rank the categories.** [Errors that are never acceptable][criteria] (step 3) come first. Rank the others by how often each fails and by what it breaks downstream. A wrong intent sends an email to the wrong place, and a wrong order number triggers a wrong lookup: high. A deadline written without "bis" changes nothing when only the deadline's presence drives the urgency: low.

## Fix

Close every specification gap in one change; spend experiments, one change at a time, only on generalization failures.

18. **Close all specification gaps in one change.** Write every missing or contradicted rule into the [prompt][prompt] and check it rule by rule, both as in step 7. No order is needed, because the target is [POLICY][policy], not a score.
    - The domain owner reviews the new text against POLICY before anything runs.
    - Fix the adoption rule before the run. The old [baseline][baseline] is not the standard here, because the old prompt contradicted POLICY: adopt unless the system gets fewer checks right per run overall or makes an error that is [never acceptable][criteria] (step 3) where the old one didn't, and read every check that got worse before adopting.
    - One ten-run eval; once adopted, it is the new baseline.
19. **Repeat steps 12 to 17 on the new [baseline][baseline].** Specification gaps that are still there get the same treatment; what is left is the list of generalization failures.
20. **Run one experiment per change.** For one generalization category at a time:
    - **Artifact:** an entry in the [measurements][measurements]: the rule fixed before the run, the counts, the verdict.
    - Fix the decision rule before the run: what counts as better, what counts as harmed, and what each outcome leads to.
    - Run one full ten-run eval of the whole change, and compare every check with the [baseline][baseline], not only the target.
    - If a guarded check fails even once, compare it with all earlier runs of the same [prompt][prompt] before any verdict; ten runs can't tell a check that never fails from one that fails 1 time in 5.
    - Never try several wordings and keep the best: on a small [golden set][golden-set] the winner partly wins by chance and partly because it suits those cases, so its score stops saying anything about inputs you haven't seen.
21. **If checks moved that you didn't expect, diagnose before rewording.**
    - Read the reasoning of the checks that moved.
    - Run variants that each leave out one suspect part, on the moved cases only. Next to them, run the unchanged system as a control, at the same time, so a change on the provider's side isn't mistaken for the effect of your change.
    - One full ten-run eval of the chosen version decides; the variant runs decide nothing.
    - If the cause is a choice the [prompt][prompt] leaves open, that is a specification failure: back to step 18.
22. **Use stronger means for what wording doesn't fix.** Roughly in rising order of cost:
    - Move the decision into code, if a fixed rule can make it after all (step 6).
    - Restructure the output: let the model quote the deciding sentence before the value, or split one field into two.
    - Add invented examples to the [prompt][prompt], never test cases.
    - Give the hard decision its own model call.
    - Use a stronger model or a higher effort setting.
    - Validate the answer in code and ask again when it breaks a rule.
    - Send uncertain cases to a person instead of deciding automatically.
23. **Choose the order of experiments, and watch for interactions.**
    - Start with the category ranked highest in step 17.
    - Changing one thing at a time can't detect two changes that affect each other. Testing every combination can, but it multiplies the runs: six parts with two settings each are 64 combinations.
    - So test a pair together only where you suspect an interaction: four variants (neither, the first, the second, both), on the cases concerned.
    - Form those suspicions from the reasoning and from checks that moved in an experiment. The reasoning is evidence, not proof.

## Keep it working

Guard what works on every change, keep the baseline current, and make it cheaper only once the failures are understood.

24. **Gate every change in CI.** On every push, and nightly, one run is judged against the guarded checks: one that fails turns the build red. A red build is a reason to look, not proof.
    - **Artifact:** the [CI gate][gate].
    - If ten runs of the unchanged system show the check still right nearly always, it was a false alarm: add the red run and those ten runs to the [baseline][baseline], so that check stops being guarded.
    - A nightly run of the unchanged system also catches a model that changed on the provider's side.
25. **Replace the [baseline][baseline] whenever the system changes.** A change to the [prompt][prompt], the schema, the model, its settings or the code around the model makes a new ten-run eval the baseline, in the same commit. Archive the old exports; their answers are still worth reading.
26. **Repeat the error analysis after every adopted change, and keep the [golden set][golden-set] growing.**
    - After each adopted change or model switch: steps 12 to 17 again.
    - Add a test case when a situation appears that no case covers, labelled from [POLICY][policy] as in step 4, and list the situation.
27. **Economise on model and effort: last.** Once the [prompt][prompt] implements the whole specification and the failure list is stable, try a cheaper model or a lower effort setting as an experiment (step 20): cost and latency against the checks it harms. Never mid-fix: a model switch moves every check at once and calls for a new [baseline][baseline] and a new error analysis.

[policy]: POLICY.md
[labelling]: LABELLING.md
[criteria]: success-criteria.md
[golden-set]: ../evals/golden/cases.ts
[situations]: ../evals/golden/situations.ts
[decisions]: decisions/
[code-or-model]: decisions/pipeline.md
[prompt]: ../src/1-extraction/extract.ts
[schema]: ../src/1-extraction/schema.ts
[harness]: ../evals/README.md
[baseline]: ../evals/baseline/
[measurements]: measurements.md
[gate]: ../evals/gate/gate.ts
[ci]: ../.github/workflows/ci.yml
[anthropic-guide]: https://platform.claude.com/docs/en/test-and-evaluate/develop-tests
[anthropic-agents]: https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents
[openai-guide]: https://developers.openai.com/api/docs/guides/evaluation-best-practices
[openai-article]: https://openai.com/index/evals-drive-next-chapter-of-ai
