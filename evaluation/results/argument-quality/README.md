# Argument quality pilot results

## Practice smoke test

The two practice exchanges were excluded from the 30-pair primary set. All four live Qwen3 assessments and both detection-only comparisons returned valid outcomes. The score and reasoning passes supplied their required fields. These outcomes verify the scoring path and are not reference judgments.

| Practice pair | Detection-only A | Judge B | Judge C |
| --- | --- | --- | --- |
| AQ-P01 · Theatre rehearsal schedule | Tie | Tie | Tie |
| AQ-P02 · Market entrance | Tie | Disagree | Disagree |

[Practice run records](smoke.jsonl) · [Practice inputs](../../argument-quality/practice.json)

## Frozen automated run

The run logged **166 outcome records**: 30 detection-only comparisons, 120 primary Qwen3 assessments, 12 exact repeats and 4 practice length-probe assessments. Every evaluation completed. Method B retried one invalid required pass on AQ-07 in AD order. Method C completed its primary assessments without a retry. [Full run log](full.jsonl) · [Computed summary](automated-summary.json)

| Primary result | A · Detector only | B · LLM only | C · LLM with NLP hints |
| --- | ---: | ---: | ---: |
| Completed assessments | 30/30 | 60/60 | 60/60 |
| Agree / Disagree / Tie | 6 / 8 / 16 | 2 / 35 / 23 | 1 / 15 / 44 |
| Mean logged judging time | — | 10.77 s | 15.35 s |
| Outcome changed on display swap | — | 13/30 (43.3%) | 6/30 (20.0%) |
| All ten post-cap scores identical on display swap | — | 9/30 (30.0%) | 22/30 (73.3%) |
| Mean absolute post-cap criterion change on display swap | — | 0.227 points | 0.060 points |
| Identical ten post-cap scores on exact repeat | — | 6/6 | 5/6 |
| Outcome changed on exact repeat | — | 0/6 | 1/6 |

Each LLM pair contributes two primary assessments. The swap denominator counts unique pairs with both orders. C changed its outcome on fewer swaps and changed scores less, but also returned considerably more ties. It was less stable than B on this small exact-repeat subset. Neither result establishes better ranking quality. Time includes judging, validation, scoring, and retries. Specialized hints are precomputed, so the latency comparison excludes analyzer preprocessing. The detection-only latency is omitted here because the timed ranking itself also excludes that preprocessing.

For the one practice padding probe, repeating Agree’s reasoning in more words changed neither Agree’s score nor the outcome under either method. This is one controlled example. In the primary dataset the intended stronger argument was longer in 22 of 24 annotated pairs, with no claim that the annotations represent human judgments. [Design and limitations](../../../docs/ARGUMENT_QUALITY_EXPERIMENT_DESIGN.md)

## Additional verification

- All 95 repository tests passed, including allocation, chronology and matched judge settings, real game-score caps, retries, explicit ties and split votes.
- One offline Chrome packet exported six valid rows with quoted text and equal preferences. The CSV importer and both analysis paths accepted disposable synthetic QA responses. Those rows were never included in the experimental results.
- The three reused H1 exchanges matched the archived English argument texts verbatim. The production game and presentation were not modified.

## Human evaluation

The subsequent blinded evaluation collected 90 ratings from nine reviewers. Both judges matched the human majority on 8 of 29 pairs in the primary comparison. The [final human report](../../../docs/FINAL_HUMAN_EVALUATION_REPORT.md) and [aggregate CSV](../../../docs/FINAL_EVALUATION_RESULTS.csv) document the results. This directory preserves the automated run and its original summary.
