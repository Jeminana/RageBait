# Structured argument analysis

Task 4 adds a standalone TypeScript pipeline. It accepts a motion, language, current turn and earlier turns in chronological order. Use stable, unique turn IDs and set each turn's side to `agree` or `disagree`. Turn text is kept verbatim so offsets refer to the original input.

```json
{
  "language": "en",
  "motion": "Libraries should open on Sundays.",
  "turn": {
    "id": "r2-agree",
    "side": "agree",
    "text": "Libraries should open on Sundays because some readers work Saturdays."
  },
  "history": [
    { "id": "r1-disagree", "side": "disagree", "text": "Weekend staffing would cost more." }
  ]
}
```

Save the input as JSON and run `npm run nlp:analyze -- input.json`. Pass `-` in place of the path to read from standard input. Use `npm run --silent` if you want to pipe the raw JSON to another command. The integration entry point is `analyzeArgument` in [the pipeline](../src/analysis/pipeline.ts). The playable match still uses its opponent and judge fixtures.

| Output | Baseline behavior |
| --- | --- |
| Argument mining | Provides an explicit claim when found, supporting reasons, and evidence spans. A span has zero-based UTF-16 offsets with an exclusive end and an exact text slice. `null` and empty lists represent absent content. |
| Fallacy | Reports a candidate label and source span for a matched pattern. Candidate labels have no effect on gameplay or HP. |
| Consistency | Compares the turn's claim with the best lexical match from the same speaker's prior turns. Shows both spans if a comparison is made. Matches can be consistent, contradictory, neutral or uncertain. |
| Relevance | Scores token overlap with the motion and most recent opposing turn separately. |
| Claim type | Uses phrasing and evidence cues to identify factual, subjective, hypothetical, mixed or uncertain claims. |

## Versioning and local fallback

The baseline is `rules-0.2`, with a 0.25 relevance threshold and a 0.60 consistency threshold plus at least two shared terms for consistency. It uses the `study-seed-pilot-1` labels and the `pilot-1` dataset. The claim and reason extractor supports English, Korean and Malay. The other rule modules run in English. The baseline can miss paraphrases, implicit arguments and changes in scope. Its relevance scores measure lexical overlap. An evidence span marks text presented as support.

Each module is replaceable. If one is unavailable or returns an invalid label or span, the structured pipeline can send one request for the affected fields to a local Ollama model. The caller can configure its locally installed Qwen3 tag through `RAGEBAIT_OLLAMA_MODEL` and optionally set `RAGEBAIT_OLLAMA_URL` to a loopback origin. The default origin is `http://127.0.0.1:11434`. The adapter uses [Ollama's chat endpoint](https://docs.ollama.com/api/chat) in JSON mode, with temperature 0 and a 30-second timeout. It locates returned quotes in the input and rejects missing or ambiguous spans. A fallback event records the module, reason, outcome and structured condition without including the text. Each output records its source as `specialized`, `llm_fallback` or `unavailable`.

The adapter was exercised against simulated HTTP responses and a workspace-local Qwen3 runtime. The portable runtime configuration is in the [local opponent guide](LOCAL_OPPONENT.md). A non-English input through the analyzer can exercise fallback for modules whose rules are English-only.

## Fixture metrics

```sh
npm run nlp:eval -- test
npm run nlp:eval -- all
npm test
```

The runner reports E1–E3 classification accuracy, per-label precision, recall and F1, macro F1 over observed classes, confusion matrices and coverage. E4 reports exact-offset span precision, recall and F1, with exact-match rates by field and across all mining fields. Missing outputs are counted separately. Metrics with no denominator are `null`. The output includes the synthetic cases, predictions and source counts for review.

The six labelled seed cases exercise the workflow. In the all-split smoke run, E1 and E4 matched the available labels and spans, E2 matched four of six cases and missed both soft consistency examples, and E3 matched four of six cases. The seed has no positive evidence annotation, so evidence span F1 is unavailable in that run. The test suite covers extraction with evidence separately.

## Fine-tuning priority

Start with claim and reason extraction because Task 5's comparison depends on it. Expand the topic-disjoint labelled corpus, adjudicate pilot disagreements, and evaluate exact spans on a frozen held-out split before selecting a checkpoint. Next, expand examples for relevance and consistency that depend on paraphrase or changed scope. Record the base checkpoint, data version, label definitions, decoding settings and coverage before generating human-study samples. The current module settings are provisional and no fine-tuning run was performed.
