# Model study run and participant handoff

The [candidate dataset](../evaluation/datasets/model-candidates.json) defines ten synthetic scenarios across three motion families. Each has English, Korean and Malay versions. The H1, H2 and H4 candidate batches each attempt 30 items. The translated versions share a group ID. Treat the report as covering ten underlying scenarios and three topic families when interpreting independence. The motions are disjoint from the labelled analyzer seed's train, development and test topic families.

## Generate and inspect candidates

Start the workspace-local model as shown in the [opponent guide](LOCAL_OPPONENT.md). The run records hashes for the data, resolved inputs, model and chat template, prompt versions, run settings, results, fallback events and retrieved excerpts.

```powershell
$env:RAGEBAIT_MODEL = 'qwen3:4b'
$env:RAGEBAIT_LLAMA_URL = 'http://127.0.0.1:11435'
$env:RAGEBAIT_MODEL_DIGEST = 'sha256:3e4cb14174460404e7a233e531675303b2fbf7749c02f91864fe311ab6344e4f'
npm run --silent study:generate -- evaluation/results/model-candidates-1.jsonl
npm run --silent study:summary -- evaluation/results/model-candidates-1.jsonl
```

The generator creates a new file and writes each case as it completes. To keep the archived run, use a new filename for another generation. The model comparison runs both arms against the same input. H4 reuses the same extraction across arms. The summary reports valid output counts, language coverage, missing results, extraction fallback counts, latency, citation counts and Recall@5 against the hand-selected local references. The curated source is included at setup, so recall here checks source coverage of the supplied references. The human judgments are needed to evaluate factual accuracy, citation correctness and the comparative quality of the replies.

The archived run has 30 H1 argument pairs with judge scores, 30 H2 response pairs and 30 H4 response pairs, with ten items of each type per language. The RAG-on arm emitted 33 claim-linked citations. Three H1 judgments were rerun with the same checkpoint and prompt after handling a model's inexact fallacy quotation separately from its rubric scores. The H2 and H4 outputs come from the original frozen run. The later gameplay stance check is part of the H3 demo build. [Run summary](../evaluation/results/model-candidates-1-summary.json) · [Reviewed candidate archive](../evaluation/results/model-candidates-1-reviewed.jsonl)

## Prepare the human pilot

Select eligible items by language and assign about six H2 items per participant while balancing coverage across items. The packet exporter gives each study code a reproducible A/B order and removes model ratings from H1. Review every selected item for a usable response, natural language, stance adherence and appropriate source material before sharing. The archived JSONL is for facilitators because it contains model ratings and condition labels.

```sh
npm run --silent study:blind -- evaluation/results/model-candidates-1-reviewed.jsonl H2 P-00000001 H2-001 H2-002 H2-003
```

Give participants the matching [questionnaire and consent materials](HUMAN_EVALUATION.md). Use the current live build for the intended H3 gameplay evaluation. Its survey supports unavailable ratings for features omitted from this build.

For H3, append `?study=h3` to the game URL and give the player a study code such as `P-00000001` and a session ID such as `H3-001`. Use the same IDs on both questionnaires. The setup offers separate choices for saving the transcript and allowing redacted excerpts to be shared with study evaluators. Both start unchecked.

The game saves an opted-in transcript when the match reaches results. On the server, check `.ragebait-runtime/h3-transcripts` for the file named with the study code and session ID. Keep those files private. Use `shareWithEvaluators` to check permission before preparing an excerpt. Remove names, identifying details, and study codes from anything shared with evaluators. Delete the saved file if the participant withdraws and check the three-week deletion date against their last study activity.

## Analyze consented responses

Keep the consent and scheduling ledger separate from ratings. Supply one JSON array of consented study records with the form's IDs and field names. H3 pre and post responses are merged by study code and session ID before analysis. The analyzer filters records through the consent and identifier allowlist.

```sh
npm run --silent study:analyze -- responses.json evaluation/results/model-candidates-1-reviewed.jsonl
```

The report provides H1 Spearman correlation, mean absolute error, winner agreement with ties, and human pairwise winner agreement. H2 restores the private A/B mapping for preference and paired score differences. H3 reports rating means and paired changes with attrition. H4 counts evidence-supported and uncertain claims, verifiable accuracy, citation coverage, citation correctness and relevance separately by arm. Zero denominators produce `null`. Qualitative themes require review of consented, redacted feedback.
