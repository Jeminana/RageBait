# Expanded baselines for fallacy, consistency and extraction

The existing English structured rules scored 323 additional inputs with zero unavailable outputs. No pretrained detector was added for these three components. Results use the public annotation schemes described below. Human judgment counts refer to the upstream benchmark labels. [Metrics and confusion matrices](component-metrics.json) · [Per-item predictions](component-predictions.jsonl)

| Component | Source | N | Main result |
|---|---|---:|---|
| Fallacy | LOGIC public test subset | 53 | 0/53 correct, macro-F1 0.000 |
| Fallacy | Unverified synthetic challenge | 50 | 16/50 correct, macro-F1 0.280 |
| Consistency | SNLI public test subset | 120 | 45/120 correct, macro-F1 0.246 |
| Extraction | IAM public test, composed claim/evidence turns | 100 | Claim exact-span F1 0.000, evidence exact-span F1 0.075 |

## Fallacy detection

LOGIC has positive fallacy-category annotations. The repository test CSV contributed all 41 eligible `ad hominem` and 12 `false dilemma` rows after normalized deduplication. Other LOGIC categories were excluded. In particular, the broader extension family was never relabeled as straw man, and this selection has no clean negative examples. Both supported types were missed in all 53 cases, with 53 `none` outputs and zero recall for either class. Their precision is undefined. Clear data redistribution terms could not be verified from the upstream repository, so local prediction logs keep row IDs, hashes, labels and offsets and omit source text. [LOGIC repository](https://github.com/causalNLP/logical-fallacy) · [LOGIC paper](https://arxiv.org/abs/2202.13758)

The extra synthetic test has 10 each of ad hominem, false dilemma, slippery slope, straw man and clean turns. Straw man includes an opposing turn. Ad hominem matches 1/10, false dilemma 2/10, slippery slope 1/10 and straw man 2/10. The predicted fallacy labels have precision 1.000 on this small authored set, with 10/10 clean turns classified correctly. Formulations without the detector's short list of insults or explicit choice phrases were frequently returned as `none`. For example, `FALL-SYN-011` dismisses a proposal based on the speaker being a washed-up comedian. The insult differs from the rule's lexical triggers. The difference from the old 2/2 fixture is consistent with its two labels and the broader coverage here.

## Consistency

Sampled 40 examples per class from the English SNLI test split, with seed 42 and no repeated normalized premise or hypothesis across selected rows. The premise is the earlier same-side statement and the hypothesis is the current turn. Entailment is mapped to `consistent` as a one-way support proxy, contradiction to `contradiction`, and neutral to `neutral`. Contradiction and neutral remain distinct. SNLI consists of scene descriptions and is a proxy for the logical relationship between claims. It cannot capture debate speaker attribution, temporal context or the full range of consistent positions. [SNLI paper](https://arxiv.org/abs/1508.05326) · [CC BY-SA 4.0 test mirror](https://huggingface.co/datasets/stanfordnlp/snli)

| Reference | N | Precision | Recall | F1 | Predicted consistent / neutral / contradiction |
|---|---:|---:|---:|---:|---:|
| Consistent (entailment proxy) | 40 | 0.833 | 0.125 | 0.217 | 5 / 35 / 0 |
| Neutral | 40 | 0.351 | 1.000 | 0.519 | 0 / 40 / 0 |
| Contradiction | 40 | — | 0.000 | 0.000 | 1 / 39 / 0 |

The rule predicted neutral on 114 of 120 pairs. It first requires at least two shared normalized words and a lexical score of 0.60 before a pair can reach its consistency/negation decision. Even with a matching pair, operational contradiction depends on a change in the supported negation cues. This leaves semantic mismatches such as incompatible activities or participants difficult to detect. The old two-case fixture had zero reference contradictions, while this run directly measures contradiction recall.

## Argument extraction

Sampled 100 IAM CEPE test pairs with seed 42, using original claim/evidence links and forbidding repeated normalized sentences. Each input is composed by concatenating the annotated claim sentence with one linked evidence sentence. Gold offsets are full sentence spans in UTF-16 units, with punctuation preserved. This evaluates span recovery from a two-sentence turn using author-labeled claim and evidence roles. It does not measure document-wide extraction or separate reasons because IAM CEPE does not annotate a third reason role. No evidence sentence was mapped to a gold reason. Public reference inputs carry upstream annotations. The evaluation inputs are mechanically constructed from them, and no new human verification was performed. Source text is omitted from the derived logs where an explicit IAM code or dataset redistribution license could not be verified. [IAM paper](https://aclanthology.org/2022.acl-long.162/) · [IAM repository](https://github.com/LiyingCheng95/IAM)

| Role | Gold | Predicted | Exact matches | Exact P / R / F1 | Token F1 |
|---|---:|---:|---:|---:|---:|
| Claim | 100 | 100 | 0 | 0.000 / 0.000 / 0.000 | 0.916 |
| Evidence | 100 | 7 | 4 | 0.571 / 0.040 / 0.075 | 0.202 |

Joint exact match was 0/100. For 84 claims, the predicted text became identical to the gold text when trailing sentence punctuation was ignored. The strict metric is therefore highly sensitive to the annotation boundary convention. Evidence presents a different problem. In 89 cases, a predicted **reason** matched the exact gold evidence coordinates. The extractor often located the sentence while assigning the wrong role. The original 2/2 exact fixture had no positive evidence spans.

Run `python evaluation/topic-relevance/components.py` after fetching public inputs. Source hashes and prediction row IDs are preserved for reproducing these selections. [Windows reproduction commands](DATASET_DOCUMENTATION.md#reproduce-on-windows)
