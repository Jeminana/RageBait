# RageBait final NLP experiment report

RageBait implements rule-based argument analysis, Qwen3 rebuttal generation, Qwen3 rubric judging and retrieval on supported topics. The strongest comparison holds the judge model and inputs fixed while toggling structured NLP signals. The signals lowered display-order changes from **13/30 to 6/30**, increased ties from **23/60 to 44/60**, and produced **no observed gain in primary human-majority agreement (8/29 in each arm)**. The detector fixtures are too small to support general accuracy claims.

## Implementation and experimental versions

| Component | Current mechanism | Model, training and benchmark scope |
| --- | --- | --- |
| Argument mining | Rule-based clauses and language markers identify claim, reason and evidence spans in English, Korean and Malay. Separate code handles fallback when enabled. | No learned mining weights. The saved E4 test uses two English examples. A marked evidence span locates presented support and does not verify it. |
| Fallacy candidates | English lexical patterns and context checks produce candidate labels and quoted spans. The production judge has its own contextual labels and validates actionable findings against the text. | No trained independent detector. E1 tests the rules. The three-case mode check tests Qwen3 structured fallacy labels and challenge validation separately. |
| Contradiction and consistency | English rules match claims against earlier same-side turns using shared terms and negation cues, with neutral/uncertain when appropriate. | No trained NLI checkpoint. E2 samples consistent and neutral items only. |
| Topic relevance | English lexical overlap against the motion and, when available, the opposing point. | No embedding or neural relevance baseline in the archived comparison. E3 tests two relevant items and exposes under-coverage of relevant wording. |
| Rebuttal generation | The hybrid opponent passes structured analysis and dialogue context to Qwen3. Prompt policies define opponent modes, and output checks handle validity, repetition and citations. | Upstream Qwen3-4B, Q4_K_M GGUF, used directly. Historical baseline is the same model without structured analysis. E5–E7 assess completion and latency and require H2 for quality. |
| Rubric judging | A separate two-pass Qwen3 path produces five 1–5 scores and explanatory/verification fields. The engine validates findings and applies caps. The game handles competitive tiebreaks and Scholar synthesis separately. | Same pretrained family, no training. The offline B/C ablation adds signals only to C. The production opponent's structured generation does not imply that production judging receives the full C packet. |
| Retrieval and citation | A local, motion-keyed curated source catalog with optional bounded Wikipedia search for eligible known topics. The generator sees the returned context and links recognized sources. | Retrieval is code and evidence selection, not a learned retriever or weight update. E8 contrasts retrieval enabled and disabled in the same hybrid generator. New public preset topics do not have equivalent curated coverage. |
| Claim typing and Scholar synthesis | Claim-type signals distinguish values, hypotheticals and factual assertions using rule/prompt logic. The current Scholar finish can call the local model for a synthesis. | No standalone claim-type accuracy result or current Scholar human study. |

Repository evidence shows no project-trained detector, LoRA adapter, fine-tuned checkpoint, optimizer run or training curve. The labelled seed has six English examples in three topic-disjoint two-item splits (libraries, bus-stop shade and tool lending). Their train/dev/test names do not establish weight fitting. The archived candidates used `rules-0.2` (relevance threshold 0.25, consistency threshold 0.60 plus overlap requirements), `opponent-0.4` and `judge-0.2`; the current generation/judge versions are `opponent-0.12` and `judge-0.3`. The candidate manifest records `qwen3:4b`, archived model SHA-256 `3e4cb14174460404e7a233e531675303b2fbf7749c02f91864fe311ab6344e4f`, temperature 0, seed 42, thinking disabled and 4,096-token context. The frozen judge run has its own dataset and source digests and does not stand in for every current game build. [Rule code](../src/analysis/rules.ts) · [Analysis docs](ARGUMENT_ANALYSIS.md) · [Generator](../src/opponent.ts) · [Judge](../src/model-judge.ts) · [Retrieval](../src/retrieval.ts) · [Archive config](../evaluation/results/model-candidates-1-summary.json) · [Local runtime](LOCAL_OPPONENT.md)

## E1–E4 · Synthetic component fixtures

The archived test uses two `pilot-1` English tool-lending cases with rule fallback disabled. Accuracy uses correct labels ÷ two scored cases. Macro-F1 is the unweighted mean of the archived label F1 values. Precision is true positives ÷ predicted positives, recall true positives ÷ reference positives. An undefined precision or recall is denoted by —. Span F1 uses exact reference spans, and combined exact match requires the extracted fields to match. No paired improved model was evaluated on this frozen split, so an improvement estimate is unavailable.

| Task | Archived rule result | Class or field detail | Remaining weakness |
| --- | --- | --- | --- |
| E1 · Fallacy | **2/2**, accuracy 100%, macro-F1 1.000 | None and slippery slope each appear once and are correct. Both labels have P/R/F1 1/1/1. | No evidence about performance on broader fallacy types, ambiguity or authentic conversation. |
| E2 · Consistency | **1/2**, accuracy 50%, macro-F1 0.333 | Consistent → neutral once, neutral → neutral once. Consistent P/R/F1 —/0/0. Neutral 0.5/1/0.667. | No contradictory reference examples, so contradiction recall is unavailable. |
| E3 · Relevance | **0/2**, accuracy 0%, macro-F1 0 | Both relevant examples → off-topic. Relevant P/R/F1 —/0/0. Off-topic 0/—/0. | Both positives missed. No gold off-topic example for specificity. |
| E4 · Mining | **2/2** exact, combined span P/R/F1 1/1/1 | Claims and reasons exact. Both reference evidence fields are empty. | Evidence-specific P/R/F1 undefined. No Korean or Malay gold spans. |

ANN-005, on saving household money with borrowed tools, was labelled off-topic despite matching the tool-lending motion and neutral despite a consistent reference label. The relevance score was 0.2 below the 0.25 threshold. ANN-006, an extreme hypothetical about giving away every public asset, was correctly labelled slippery slope but also wrongly marked off-topic at 0.2. The earlier all-six-examples smoke checks gave 6/6, 4/6, 4/6 and 6/6 exact for E1–E4. They combine partitions and belong in pipeline QA. [Raw fixture outcomes and confusion matrices](../evaluation/results/nlp-fixture-test.json) · [Inputs](../evaluation/datasets/study-seed.json) · [Runner](../evaluation/analysis_scripts/run-nlp.mjs) · [Metrics](../evaluation/analysis_scripts/nlp-metrics.mjs) · [All-slice check record](FINAL_PRESENTATION_AUDIT.md#5-pretrained-and-fine-tuned-models-evidence-inventory-and-technical-findings)

## E5–E8 · Generation, multilingual coverage and retrieval

The archived paired candidate program uses **10 authored scenarios in three languages**, 30 records per comparison, and includes 10 records per language. Parallel translations share a scenario. A generated pair requires valid replies from both conditions. Times are arithmetic means of logged generation events in each 30-output arm. Successful generation establishes technical availability for these inputs. It does not measure human preference, stylistic differentiation or fidelity.

| Experiment | Baseline | Proposed condition | Absolute observed difference |
| --- | --- | --- | --- |
| E5/E7 · Generate matched counterarguments | LLM-only, no retrieval. 30/30 valid, 3.713 s | Hybrid with structured analysis and no retrieval. 30/30 valid, 3.957 s, zero logged extraction fallbacks or unavailable extractions | 0 pp completion; **+0.244 s** duration. Quality effect unmeasured. |
| E6 · Multilingual coverage | LLM-only produced 10/10 valid cases in each of English, Korean and Malay within the matched run | Hybrid also produced 10/10 per language. Retrieval experiment also complete 10/10 per language. | 0 pp on case completion. No independent cross-language quality or language-adherence gold evaluation. |
| E8 · Retrieval ablation | Hybrid, retrieval off. 30/30 valid, 3.498 s | Hybrid, retrieval on. 30/30 valid, 4.093 s. 33 citations emitted. | 0 pp completion; **+0.595 s** duration. Human factual accuracy, unsupported claims and citation correctness unavailable. |

E8 Recall@5 averages the fraction of curated relevant IDs in the first five returned IDs for each eligible case. It was **1.000 across 30 inputs**, with all 30 reference hits and a seeded curated reference. It therefore measures retrieval coverage under the archived setup. No claim-to-citation entailment was assessed (0 checked links). The archive also records **30/30 original H1 candidate judgments after repair**, including three recovered entries. These are model outputs awaiting the former human protocol. [Summary](../evaluation/results/model-candidates-1-summary.json) · [Original candidate log](../evaluation/results/model-candidates-1.jsonl) · [Reviewed candidate log](../evaluation/results/model-candidates-1-reviewed.jsonl) · [Candidate runner](../evaluation/analysis_scripts/run-study.mjs) · [Summary logic](../evaluation/analysis_scripts/model-study.mjs) · [Retrieval metric](../evaluation/analysis_scripts/retrieval-metrics.mjs)

## Offline judge ablation · Frozen 30-pair English pilot

The study uses 30 distinct motions and a frozen digest, with two practice pairs excluded. A counts determinate faults common to both sides, retaining ties. B runs the production-style rubric judge without structured analysis. C adds spans, claim type, fallacy, consistency, relevance and provenance. B and C hold checkpoint, English Debater configuration, round inputs, facts and prior utterances, evidence, decoding, validation and caps fixed. No external retrieval. AD and DA change only which side is displayed first. The runner logs two base orders per model, allows one identical retry, and ranks the timed post-cap totals with an explicit tie and no gameplay tiebreak.

| Metric | A · faults | B · baseline | C · assisted | C minus B |
| --- | ---: | ---: | ---: | ---: |
| Primary completion | 30/30 | 60/60 | 60/60 | 0 pp |
| Agree / Disagree / Tie over primary runs | 6 / 8 / 16 | 2 / 35 / 23 | 1 / 15 / 44 | +21 ties (+35.0 pp) |
| Outcome changed on display-order swap | — | 13/30 | 6/30 | −7 pairs (−23.3 pp) |
| All ten capped scores identical on swap | — | 9/30 | 22/30 | +13 pairs (+43.3 pp) |
| Mean absolute capped criterion drift on swap | — | 0.227 | 0.060 | −0.167 points |
| All ten capped scores identical on same-input repeat | — | 6/6 | 5/6 | −1 pair (−16.7 pp) |
| Outcome changed on same-input repeat | — | 0/6 | 1/6 | +1 pair (+16.7 pp) |
| Mean judging latency | — | 10.77 s | 15.35 s | +4.58 s |
| AD human-majority agreement | 9/29 | 8/29 | 8/29 | 0 pp |
| AD human total MAE, post-cap | — | 5.939 | 5.672 | −0.267 points |
| AD human Spearman, post-cap | — | 0.228 | 0.242 | +0.014 |

The **166** outcomes are 30 A, 120 base B/C, 12 B/C same-input repeats and four practice padding assessments. B retried one primary run (AQ-07 AD) and completed it. Repeat percentages use six comparable pairs per method and swap statistics use 30 per method. Criterion drift averages absolute differences across ten matched scores for each pair. Latency is the mean across 60 primary events per judge, including validation, scoring and retry where applicable but excluding signal preprocessing. Tie-heavy predictions can mechanically yield fewer switches. The single practice padding change had no score or winner effect and cannot establish length invariance. Intended stronger arguments were longer on 22/24 author-annotated pairs. The prespecified seven relevant/no-obvious-fault pairs yielded 1/7 majority agreement for each method. Human metrics and paired intervals are documented in the [human report](FINAL_HUMAN_EVALUATION_REPORT.md).

An additional tally of the saved outcomes grouped the two primary orders for each pair and arm. It used all 30 pairs per arm and ran no model inference.

| Two-order outcome | B | C |
| --- | ---: | ---: |
| Tie in both orders | 5/30 | 19/30 |
| Winner in one order and tie in the other | 13/30 | 6/30 |
| Same non-tie winner in both orders | 12/30 | 5/30 |
| Agree ↔ Disagree reversal | 0/30 | 0/30 |

The reduction involved winner-to-tie transitions. C produced more stable ties and fewer stable non-tie winners. These counts support reporting the lower flip rate alongside the outcome mix. They do not identify how many changes would have occurred if the two judges had the same tendency to tie. The point estimates for total MAE and rank correlation improved slightly in AD, while exact human-majority agreement remained unchanged. [Fixed outcome log](../evaluation/results/argument-quality/full.jsonl) · [Presentation research questions](FINAL_RESEARCH_CONCLUSIONS.md)

Automated findings were recorded before human import. They match the automated block from the rerun of the saved-log analysis. The human figures were reproduced from the nine submitted CSVs and that same log, without executing fresh model inference. The current `src/game.ts` and `src/model-judge.ts` hashes differ from their frozen-run manifest entries. The runner, experiment adapter, analyzer rules, pipeline, client and retrieval sources listed in that manifest matched their recorded hashes. The saved-log analysis reproduces the historical measurements. A fresh inference run against the current implementation would be a new measurement. [Design](ARGUMENT_QUALITY_EXPERIMENT_DESIGN.md) · [Runner](../evaluation/argument-quality/run.mjs) · [Analyzer](../evaluation/argument-quality/analyze.mjs) · [Full log](../evaluation/results/argument-quality/full.jsonl) · [Automated summary](../evaluation/results/argument-quality/automated-summary.json)

## Archived mode, challenge and developer diagnostics

| Historical mode | Valid arguments / all attempts | Mean time, all attempts | Model total mean, judged subset | Human ratings |
| --- | ---: | ---: | ---: | ---: |
| Keyboard Warrior | 4/4 | 3.2765 s | 15.75/25 (4) | 0 |
| Debater | 1/4 | 8.3305 s | 15.00/25 (1) | 0 |
| Scholar | 0/4 | 8.5843 s | Undefined (0) | 0 |

The same four English workweek inputs were run for each mode. Accepted output fractions count valid argument responses over attempts. Mode means are sensitive to failed attempts and unequal judged subsets, so the totals should not be read as a quality ranking. The separate three-case challenge check labels fallacy type correctly in **1/3** and challenge validity correctly in **3/3**. The same slippery-slope wording appeared in two challenge contexts. In those two, the saved structured fallacy label was missing even when reasoning text described a leap. The challenge metric checks the validated challenge decision and does not substitute for fallacy label accuracy. Neither benchmark covers current Scholar motion synthesis. Independently, the owner reports one gameplay match with the original Scholar and zero tests of the redesigned no-winner mode. [Mode runner](../evaluation/analysis_scripts/run-debate-modes.mjs) · [Archived numeric results](../evaluation/results/debate-modes.json) · [Gameplay provenance](QUALITATIVE_GAMEPLAY_FEEDBACK.md)

The developer rehearsal documents a historical complete English game with three regular rounds and Final Stand, four live replies and six linked citations, plus separate later-round and Korean/Malay smoke exchanges. Local preflight and rehearsal logs have 19 and 3 candidate case rows, respectively. Debate-score smoke/empty/scored artifacts and browser checks are engineering diagnostics. They are excluded from independent evaluation, and their inputs may overlap other runs. The one documented live pets diagnostic scored two substantively different preference arguments **13–13**, with Support 1 for each. It demonstrates the production scoring path and motivates a claim-type support test. [Rehearsal](DEMO_REHEARSAL.md) · [Build manifest](../evaluation/results/demo-build.json) · [Pets diagnostic](FINAL_PRESENTATION_AUDIT.md#actual-one-exchange-diagnostic)

## Reproduction and open comparisons

Use the archived JSON and JSONL outputs when reproducing reported numbers. For E1–E4, use `run-nlp.mjs` on the two held-out examples, then compare metrics and confusion cells. For E5–E8, the summary command in the study run guide folds the saved candidates into arm-level means, coverage and retrieval metrics. For AQ, the stored-log analyzer checks the frozen dataset digest and matches pairs by ID, method, display order and repeat. Use the paired comparisons and their native denominators in the [aggregate CSV](FINAL_EVALUATION_RESULTS.csv). Blank numerator/denominator or interval fields indicate an inapplicable count or an uncomputed interval. The documentation task left archived result files and application inputs untouched.

The next meaningful comparisons require larger adjudicated and topic-disjoint detector corpora, blinded H2 ratings, claim-level H4 verification, a balanced and length-controlled judge holdout with external baselines, and current versioned mode trials. No training-vs-pretrained improvement, multilingual accuracy comparison, end-to-end retrieval factual gain or Scholar learning effect was executed in the available data. [Study run guide](STUDY_RUN.md) · [Offline commands](EXPERIMENT_EXECUTION_GUIDE.md)
