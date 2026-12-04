# Ways to use a tool (Module 4.1)

Moved from CLAUDE.md on 04.12.2026, wording unchanged. A section named in
the text ("see Mock ERP (Module 4.3)") is another file in this folder;
CLAUDE.md, "Where things are", lists the exceptions.
The second section, Tool calling, was part of the Stack facts.

One file per way in 04_module/ (deleted in 4.9; at the tag `module-4`).
Parts 1–4 ask "Where is my order 44821?" with two tools, getOrderStatus and
checkStockLevel (invented data). Every number below is from one run: what can
happen, not how often.

| Way | Who picks the call | Who runs it | Result back to the model | File |
|---|---|---|---|---|
| Code only | code, from fields it already has | code | no | none (today's pipeline) |
| Routing: the model names the call, code acts | model: a `tool_use` block, or a field in the structured answer | code | no | part1, round 1 only (see its comment); experiment-extraction-plus-tool.ts |
| Native tool calling, loop by hand | model | our loop | yes, in a new request with the whole history | part1-loop-by-hand.ts |
| Native tool calling, loop by the SDK | model | the SDK (`execute`, `stopWhen`) | yes | part2-loop-by-sdk.ts |
| Prompt-based tool calling (ReAct-style) | model: an `action` field in structured output, no `tools` | our loop | yes, as a user message | part3-action-field.ts |

- Parts 1 and 2 send the same two requests and give the same answer. The
  difference between the two files is what the SDK's loop takes over: the
  switch over tool names, appending the results, the stop condition. Part 3
  gets the same answer in two requests with no `tools` in either.
- part4-tool-choice.ts, one request per setting: `auto` 655 input tokens,
  getOrderStatus; `required` 775, getOrderStatus; `none` 15, no tool, and the
  model answered as a general chatbot ("retailers"); forced `checkStockLevel`
  784, input `{ orderNumber: 44821 }`. Two short tools cost about 640 input
  tokens per request; one tool on top of the extraction about 460–570.
- The extraction with a getOrderStatus tool, E-06, DEFAULT_SYSTEM and
  src/1-extraction/schema.ts unchanged:
  - no field for the choice (first version of experiment-extraction-plus-tool.ts,
    not committed): the answer was a tool call only, no extraction
    (`NoOutputGeneratedError`).
  - a `nextAction` field added in the experiment file only, its description
    saying the tools are listed only to be named there
    (experiment-extraction-plus-tool.ts): one request, a complete extraction
    plus `nextAction` getOrderStatus "A-44821", no tool call. 2,696 input tokens
    (the extraction alone 1,892–2,004), 172 output (41 thinking).
  - `execute` plus `stopWhen: isStepCount(3)`
    (experiment-extraction-after-lookup.ts; the order record the tool returned names customer
    K-40928): request 1 called getOrderStatus, request 2 returned the
    extraction, and `output` was parsed from it. customerNumbers stayed `[]`
    (label `[]`): the ERP's number did not leak in this run. 2,461 + 2,604
    input, 91 + 98 output tokens, about 1.2 US cents.
- Where the ERP lookup sits was decided in 4.2: see ERP stage.

## Tool calling (Module 4.1; `ai` 7.0.93, `@ai-sdk/anthropic` 4.0.49)

Each fact says how it was checked: in the source (node_modules/ai/src), with a
fake fetch (no API), or in a real run of a 04_module/ script (deleted in 4.9;
read at the tag: `git show module-4:04_module/<file>`).

- `result.output` is parsed from the last step only, and only if that step's
  finishReason is `stop`, or is not `tool-calls` and has text
  (generate-text.ts lines 1563–1579). Otherwise reading it throws
  `NoOutputGeneratedError`. An answer with JSON text and a tool call ends in
  `tool-calls`: `text` holds the JSON, `output` throws. Source; real runs for a
  tool call only (throws) and for an extraction after a lookup (parsed from
  request 2); fake fetch for the mixed answer.
- `result.text` is the last step's text and never throws (an empty string if
  the loop stopped on a tool call). `result.toolCalls` and `result.toolResults`
  collect every step. Source.
- Without `stopWhen` the SDK sends one request. A tool with `execute` still
  runs; its result lands in `result.toolResults` and the model never sees it.
  With `stopWhen: isStepCount(n)` the SDK sends the result back and asks again,
  up to n requests. Fake fetch; the loop also in real runs.
- `toolChoice` on the wire: `auto` → `{"type":"auto"}`, `required` →
  `{"type":"any"}`, `{ type: "tool", toolName }` →
  `{"type":"tool","name":…}`, `none` → the provider removes `tools` and
  `tool_choice` from the body (15 input tokens; the model no longer knows the
  tools exist). Real runs.
- Forced tool use (`required` or a named tool) is accepted by claude-sonnet-5.
  Per Anthropic's thinking docs the answer then starts with the tool call,
  without thinking, and Claude Opus 5.5, Sonnet 5.5, Fable 5.1 and Mythos 5.1
  refuse forced tool use with a 400. Check this before changing the model ID.
  Real run for sonnet-5 (no thinking block, but `auto` had none either on that
  question); docs only for the rest.
- Tool inputs are not schema-enforced: a forced checkStockLevel came back with
  `{ orderNumber: 44821 }` (wrong field, a number). The SDK does not throw; it
  keeps the call with `invalid: true` in `dynamicToolCalls` (not
  `staticToolCalls`) and adds a `tool-error` part, so a hand loop over
  `staticToolCalls` never sees it. `strict: true` on the tool is the candidate
  fix; not tried (4.4). Real run; source and fake fetch for where it is kept.
- An error thrown in `execute` goes to the model as a `tool_result` with
  `is_error: true` and the content `Error: <message>`. Fake fetch.
- `toolsContext` values reach `execute` as `context` and never appear in the
  request body, so they can carry what the model must neither see nor set, such
  as the requester's identity (4.4). Fake fetch.
- Thinking blocks from a tool turn go back in the next request unchanged,
  signature included; the SDK does this. Real run.
- AI SDK 7 renames: `instructions` replaces `system` (deprecated, still
  works); `isStepCount` replaces `stepCountIs` (kept as an alias). Source.
  src/1-extraction/extract.ts passes `instructions` since 4.9 (the option of the same name
  too); the request body didn't change: the wire field stays `system`, as the
  request body reference shows (docs/request-body-reference.json).
