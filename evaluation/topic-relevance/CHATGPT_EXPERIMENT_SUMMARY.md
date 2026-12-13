# RageBait expanded NLP experiment summary

The experiment ran locally on the existing RageBait structured analysis rules and in a separate experimental directory. It scored **723 input cases**, including 120 topic-relevance development pairs. The **603 held-out or baseline-only cases** comprised 413 public benchmark cases and 190 synthetic cases. Across all splits, 473 cases used independent upstream human annotations and 250 used unverified synthetic labels. This run obtained **zero new independent human verifications**. Counts are input cases, with each relevance pair counted once regardless of how many methods scored it.

| Evaluation | Public scored | Synthetic scored | Independently labeled upstream | Fresh independent reviews |
|---|---:|---:|---:|---:|
| Topic relevance, development | 60 | 60 | 60 | 0 |
| Topic relevance, held-out test | 140 | 140 | 140 | 0 |
| Fallacy baseline | 53 | 50 | 53 | 0 |
| Consistency baseline | 120 | 0 | 120 | 0 |
| Extraction baseline | 100 | 0 | 100 | 0 |
| **Total** | **473** | **250** | **473** | **0** |

## Topic relevance comparison

The public benchmark is Touché 2020 v3. Original relevance judgments of 0 are negative, and 1 and 2 are positive. The public side is a query–passage retrieval proxy. Synthetic examples cover 20 policy motions with author labels and eight categories. Each source uses 6 development and 14 held-out topics. Each held-out set has 70 positives and 70 negatives. No method saw opposing turns or judge narratives. All methods returned a prediction for every pair.

| Dataset | Method | Accuracy | Relevant precision | Relevant recall | Macro-F1 | Confusion TP/TN/FP/FN |
|---|---|---:|---:|---:|---:|---:|
| Touché | A production lexical | 0.729 | 0.678 | 0.871 | 0.723 | 61/41/29/9 |
| Touché | B lemmatized lexical | 0.736 | 0.704 | 0.814 | 0.734 | 57/46/24/13 |
| Touché | C MiniLM cosine | 0.686 | 0.810 | 0.486 | 0.673 | 34/62/8/36 |
| Synthetic | A production lexical | 0.436 | 0.400 | 0.257 | 0.417 | 18/43/27/52 |
| Synthetic | B lemmatized lexical | 0.564 | 0.800 | 0.171 | 0.485 | 12/67/3/58 |
| Synthetic | C MiniLM cosine | 0.600 | 0.570 | 0.814 | 0.581 | 57/27/43/13 |

The majority rule achieved 0.500 accuracy and 0.333 macro-F1 on each split. A retained its production cutoff of 0.25. B and C optimized macro-F1 on development labels only, with thresholds B/C of 0.40/0.66 on Touché and 0.80/0.32 on the synthetic set. The fixed-cutoff B diagnostic improved intended morphology matches from 4 to 7 out of 14 on synthetic examples. Its public predictions were identical to A. Tuned B's public macro-F1 improvement over A was 0.011.

The actual pretrained models used in the relevance run were the English NLTK averaged-perceptron POS tagger for B and `sentence-transformers/all-MiniLM-L6-v2` for C. B uses WordNet lemmatization. C ran on an NVIDIA GeForce RTX 4050 Laptop GPU with local weights, vector normalization and cosine similarity. No training was performed. On public test pairs, warm mean per-pair latency was about 0.013 ms for A, 1.49 ms for B and 7.81 ms for C. MiniLM improved synthetic synonym and morphology recall to 14/14 in each category, but called 27/28 keyword decoys and 16/28 same-domain distractors relevant. Its public false positive rate was 0.114, with false negative rate 0.514.

## Other components

- **Fallacy:** The current lexical detector missed all 53 public LOGIC ad hominem and false dilemma cases (macro-F1 0.000). On the 50-case synthetic challenge spanning four fallacy types and clean examples, accuracy was 0.320 and macro-F1 0.280. The public slice contains positives only and covers two supported categories.
- **Consistency:** On 120 SNLI pairs, accuracy was 0.375 and macro-F1 0.246. The rule missed all 40 contradictions and predicted neutral for 114/120 inputs. SNLI entailment serves as a proxy for a supported same-speaker claim, while neutral retains its own label.
- **Extraction:** On 100 two-sentence turns assembled from IAM annotated claim/evidence links, exact claim-span F1 was 0.000 and token F1 0.916. Removing trailing punctuation aligned 84 claim spans. Evidence exact P/R/F1 was 0.571/0.040/0.075. In 89 cases the rule returned the exact evidence location as a reason. IAM supplies no independent reason label for this test.

The archived two-case English fixture was fully scored on each component, with fallacy 2/2, consistency 1/2, topic relevance 0/2 and exact extraction 2/2. The earlier reproduction used the built-in held-out seed and did not attempt dataset acquisition. In the expanded run the default shell proxy refused connections, but approved public downloads worked. The official Stanford ZIP timed out, so the run used the Stanford NLP Hugging Face mirror. There is no remaining download blocker for the executed methods.

## Presentation decision

These results are suitable for academic presentation as **bounded baseline experiments**. Present the public and synthetic relevance scores separately and explain the mismatch between human retrieval judgments and in-game policy relevance. The synthetic labels still need blind review. The IAM and SNLI scores represent the documented adaptations, and the 0.011 public relevance gain carries no significance estimate. The safest deadline decision is to present the completed comparisons and defer production integration. If there is time for one follow-up, use the blank verification sheet to obtain independent labels for the high-overlap distractors and indirect arguments, then rescore using the frozen thresholds. No app, frozen study, human evaluation, or presentation file was edited during this experiment.

[Relevance experiment](TOPIC_RELEVANCE_EXPERIMENT.md) · [Dataset and reproduction](DATASET_DOCUMENTATION.md) · [Expanded component baselines](EXPANDED_COMPONENT_BASELINES.md) · [Human label verification sheet](HUMAN_LABEL_VERIFICATION.csv)
