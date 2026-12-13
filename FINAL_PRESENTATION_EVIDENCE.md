# RageBait presentation evidence

**Lead finding.** In a blinded English pilot, adding structured NLP signals changed the same judge's scoring behavior. It reduced display-order changes and made ties more frequent. Both judge conditions matched the human majority on **8/29 pairs (27.6%)** in the primary order.

## Eleven minutes, including the demo

| Time | On screen | Point to make |
| --- | --- | --- |
| 0:55 | Research question | A sound debate argument requires more than avoiding a detected fault. Strength depends on its reasoning, engagement and support. |
| 1:30 | Current Debater demo | Use pets or love, show one reply, select No POI and open a prepared result screen. Label any fixture or prepared screen. A brief Scholar screen can show the mode's synthesis purpose if time permits. |
| 1:25 | Architecture | Show rule-based mining feeding the hybrid rebuttal generator. Draw the separate five-criterion judge. Show the NLP-to-judge input only for the offline C comparison. |
| 1:05 | Earlier evidence and gameplay failure | Briefly show E1/E2/E3 counts of 2/2, 1/2 and 0/2, each on two synthetic examples. Mention the six-person qualitative playtest and one missing-reply case. |
| 1:30 | Controlled experiment | Explain 30 English pairs, fixed Qwen3 and matched prompts/settings, fault count A, LLM B, and LLM plus NLP signals C. AD/DA switches display only. |
| 2:00 | Main results table | Show 8/29 versus 8/29, 5.94 versus 5.67 total MAE, alongside swap changes and ties. Explain how one pair split. |
| 1:15 | A concrete failure | Use AQ-07 or AQ-21, including human votes and actual model totals. |
| 1:20 | Conclusion, limitations and transition | Define what the experiment shows, and identify the next test for judging and current Scholar. |

## Results to show

| Metric | B · baseline | C · NLP-assisted |
| --- | ---: | ---: |
| Primary exact agreement with human majority | **8/29 (27.6%)** | **8/29 (27.6%)** |
| Total MAE, 25-point scale | 5.94 | 5.67 |
| Spearman on 60 argument totals | 0.228 | 0.242 |
| Outcome changes under display swap | **13/30** | **6/30** |
| Ties across both orders | **23/60** | **44/60** |
| Exact score stability on identical input | 6/6 | 5/6 |

Nine reviewers contributed 90 ratings. Each of 30 pairs received three ratings. One pair split among all three choices and was excluded only from majority agreement. The one majority Equal counts. Reviewer agreement was 57/90 pairwise comparisons (63.3%). The paired C-minus-B agreement estimate was 0 pp, with a 95% pair-bootstrap interval of −20.7 to +17.2 pp. This was one English benchmark and one model.

Use the table for the core results. If using bars, place the swap-change and tie counts next to each other and print their denominators. A small diagram can show the feedback loop and the offline input ablation. Reserve criterion-level error and methodological sensitivity for Q&A. [Human figures](FINAL_HUMAN_EVALUATION_REPORT.md) · [Technical figures](FINAL_NLP_EXPERIMENT_REPORT.md) · [Chart data](FINAL_EVALUATION_RESULTS.csv)

## Lecturer Q&A

**Is detecting argument problems enough to assess quality?** No. In seven prespecified pairs designed to be relevant and free of obvious fallacies, the fault counter and both rubric judges each matched the human choice once. AQ-07 illustrates a distinction that a quality evaluator should address. The stipulated form yielded 40 legible entries versus 35 on paper. Two reviewers favored the argument that used this evidence and one chose Equal. A tied, B preferred Disagree 15–14, and C tied 15–15.

**Did NLP improve the judge?** It changed the behavior. C had fewer order-dependent decisions, more ties and 0.27 points less mean total-score error in the primary order. The observed primary agreement difference was zero. The repeated-input subset showed a change with C on one of six pairs and with B on zero.

**Why is the human denominator 29 when you rated 30 pairs?** The primary reference needs two matching votes out of three. One pair had one vote each for Agree, Disagree and Equal. Its numerical ratings still contribute to score error and rank correlation.

**Why trust the people if they disagree?** Blinding and balanced display order reduce particular sources of bias. Reviewers agreed in 57 of 90 dyadic comparisons. The reference represents this panel's judgment, with uncertainty from a small panel and authored sample. Explain that an expert-adjudicated and length-controlled holdout is the next test.

**Does RAG make the AI more factual?** Retrieval found all 30 seeded references and produced 33 citations in the archived comparison. The team has zero human-verified claim–citation links. A matched factuality evaluation is needed to answer that question.

**Did you train a model?** The project uses pretrained Qwen3-4B in a Q4_K_M GGUF. The NLP work is multilingual rule-based mining, structured generation, contextual judging, retrieval and a controlled assessment of the signal packet. No fine-tuning result was produced.

**What did the users actually test?** Six people took part in an informal playtest of an earlier game build. A Malay Scholar match showed repeated missing replies and a 78–0 result. The current Scholar ends with a synthesis and has no winner. Current Scholar, scoring fairness, enjoyment and skill improvement have no outcome validation here.

## Claims for the talk

- **Use:** “We implemented five-criterion argument scoring and tested whether specialized signals improve alignment with a blinded human panel.”
- **Use:** “The assisted judge yielded fewer display-order changes alongside more ties. Human-majority agreement was 8/29 in both arms.”
- **Avoid:** General accuracy, fairness, reduced bias, verified citation truth, three-mode effectiveness and debate-skills improvement. They each require distinct evidence.
- **Keep in scope:** The report uses an H1-related revision and qualitative gameplay evidence. H2 preference, H3 survey and H4 factual verification remain inconclusive.
