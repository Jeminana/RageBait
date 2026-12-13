# Expanded English topic relevance experiment

The production relevance rule, a lemmatized rule, and a local pretrained sentence encoder each scored 400 pairs across development and test. The held-out comparison covers **140 human-judged Touché 2020 v3 pairs and 140 unverified synthetic pairs**. Each source contributes 20 motions or questions, split into 6 development and 14 test topics. Each test set has 70 relevant and 70 off-topic pairs. All methods returned a binary prediction for every pair.

## Methods and threshold selection

- **Majority baseline.** Predict the more frequent development label. Both development sets are balanced, so the preselected tie-break is `off_topic`.
- **A · Production lexical.** Invoke the existing English relevance rule through the unchanged structured analysis pipeline. It lowercases ASCII word tokens, applies the production stop list and final-`s` normalization, and divides intersection size by the smaller token-set size. The existing threshold is 0.25. English cases yielded valid specialized outputs, so the ordinary fallback path was never needed for relevance.
- **B · Lemmatized lexical.** Apply the English NLTK part-of-speech tagger and WordNet lemmatizer in an experimental module. Keep the production ASCII token boundaries, stop list, set representation and overlap formula. Also measure **B fixed**, using the 0.25 production cutoff, to isolate the normalization change from threshold tuning. [NLTK WordNet lemmatizer](https://www.nltk.org/api/nltk.stem.wordnet.html) · [Princeton WordNet license](https://wordnet.princeton.edu/license-and-commercial-use)
- **C · MiniLM cosine.** Encode the title and the turn separately with pretrained `sentence-transformers/all-MiniLM-L6-v2` at repository revision `1110a243fdf4706b3f48f1d95db1a4f5529b4d41`. Normalize the two vectors and compute their cosine. Inference ran locally with CUDA on an NVIDIA GeForce RTX 4050 Laptop GPU. The 90,868,376-byte weight file was loaded for inference without training or fine-tuning. The model is Apache-2.0 licensed. [Model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2)

The experiment uses motion-only input for all three methods. Neither the public grading narratives nor any prior dialogue are passed to a model. The longest argument was 189 MiniLM tokenizer tokens with special tokens included, within the 256-token limit. The code tunes a distinct B and C threshold on each corpus's development topics. It evaluates candidates at 0.01 increments over [0, 1] for B and [−1, 1] for C, selects the highest development macro-F1 and resolves exact ties toward the higher threshold. The chosen threshold is applied unchanged to that corpus's test topics. The independently calibrated thresholds therefore describe two in-domain experiments, with no cross-domain threshold-transfer claim.

| Dataset | B threshold | B dev macro-F1 | C threshold | C dev macro-F1 |
|---|---:|---:|---:|---:|
| Touché v3 | 0.40 | 0.760 | 0.66 | 0.817 |
| Synthetic | 0.80 | 0.524 | 0.32 | 0.703 |

## Held-out results

Precision and recall use `relevant` as the positive class. Macro-F1 averages the two class F1 scores, and undefined precision is marked with a dash. TP, TN, FP and FN are the complete confusion counts. Mean latency is warm per-pair scoring on one machine. It includes tokenization or embedding for both texts and excludes downloads, startup, tuning and report I/O. The A timing measures its relevance handler, and C computes both embeddings together without caching the motion.

| Data | Method | Accuracy | Precision | Recall | Macro-F1 | F1 relevant / off-topic | TP / TN / FP / FN | FPR / FNR | Mean ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Touché | Majority | 0.500 | — | 0.000 | 0.333 | 0.000 / 0.667 | 0 / 70 / 0 / 70 | 0.000 / 1.000 | 0 (constant) |
| Touché | A | 0.729 | 0.678 | 0.871 | 0.723 | 0.763 / 0.683 | 61 / 41 / 29 / 9 | 0.414 / 0.129 | 0.015 |
| Touché | B | 0.736 | 0.704 | 0.814 | **0.734** | 0.755 / 0.713 | 57 / 46 / 24 / 13 | 0.343 / 0.186 | 1.613 |
| Touché | B fixed | 0.729 | 0.678 | 0.871 | 0.723 | 0.763 / 0.683 | 61 / 41 / 29 / 9 | 0.414 / 0.129 | 1.613 |
| Touché | C | 0.686 | 0.810 | 0.486 | 0.673 | 0.607 / 0.738 | 34 / 62 / 8 / 36 | 0.114 / 0.514 | 9.591 |
| Synthetic | Majority | 0.500 | — | 0.000 | 0.333 | 0.000 / 0.667 | 0 / 70 / 0 / 70 | 0.000 / 1.000 | 0 (constant) |
| Synthetic | A | 0.436 | 0.400 | 0.257 | 0.417 | 0.313 / 0.521 | 18 / 43 / 27 / 52 | 0.386 / 0.743 | 0.005 |
| Synthetic | B | 0.564 | 0.800 | 0.171 | 0.485 | 0.282 / 0.687 | 12 / 67 / 3 / 58 | 0.043 / 0.829 | 0.578 |
| Synthetic | B fixed | 0.464 | 0.447 | 0.300 | 0.449 | 0.359 / 0.540 | 21 / 44 / 26 / 49 | 0.371 / 0.700 | 0.578 |
| Synthetic | C | 0.600 | 0.570 | 0.814 | **0.581** | 0.671 / 0.491 | 57 / 27 / 43 / 13 | 0.614 / 0.186 | 7.500 |

## Synthetic category results

These counts show items correctly classified within each author-defined category. Complete counts, per-class scores, FPR, FNR and latency are in [TOPIC_RELEVANCE_RESULTS.csv](TOPIC_RELEVANCE_RESULTS.csv).

| Category | N | A | B | B fixed | C |
|---|---:|---:|---:|---:|---:|
| Relevant, high overlap | 14 | 14 | 12 | 14 | 14 |
| Relevant, low overlap | 14 | 0 | 0 | 0 | 8 |
| Relevant, synonyms | 14 | 0 | 0 | 0 | 14 |
| Relevant, morphology | 14 | 4 | 0 | 7 | 14 |
| Relevant, indirect | 14 | 0 | 0 | 0 | 7 |
| Off-topic, low overlap | 14 | 14 | 14 | 14 | 14 |
| Off-topic, misleading keywords | 28 | 1 | 25 | 2 | 1 |
| Off-topic, same-domain context | 28 | 28 | 28 | 28 | 12 |

## Error analysis and decision

At a shared cutoff, lemmatization recovered three additional synthetic morphology examples (7/14 versus 4/14). The B threshold chosen by development macro-F1 was 0.80 on synthetic data. It rejected all 14 morphology cases and reduced false positives on misleading keywords to 3/28. The best public score is B's 0.734 macro-F1, a gain of 0.011 over A on this sample. B fixed and A returned the same label on all 140 public test pairs, so the public gain measured here depends on threshold tuning. These are sample-level comparisons, with no significance estimate.

MiniLM found 14/14 of the intended synonyms and 8/14 low-overlap relevant turns, against zero for both lexical methods in those two categories. For example, it linked free public transit to fareless buses and trains (`SYN-063`). It missed the indirect access argument about affording groceries and still getting to a job interview (`SYN-062`, cosine 0.178). It also called larger-print menus relevant to calorie disclosure (`SYN-077`, 0.526) and an express bus hospital stop relevant to fare-free transit (`SYN-069`, 0.374). Topic and vocabulary similarity can remain high when the policy action, actor or purpose differs.

On Touché, MiniLM's higher cutoff produced 8 false positives and 36 false negatives, compared with A's 29 and 9. The added cost yielded different error trade-offs across the two datasets and no consistent improvement in macro-F1. For the presentation, show both results and the failure slices. Use the public comparison as evidence for this judged retrieval proxy and the synthetic comparison as a diagnostic stress test. Prioritize blinded annotation of the synthetic set and checks on genuine debate turns before choosing a relevance method for the game.

[Data and reproduction instructions](DATASET_DOCUMENTATION.md) · [Per-pair scores and labels](TOPIC_RELEVANCE_PREDICTIONS.csv) · [Frozen run configuration](topic-run.json)
