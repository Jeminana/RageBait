# Topic relevance datasets

The task is binary English motion-only relevance. A relevant turn supports, opposes, or gives a practical consequence or condition that bears on the decision in the motion. A turn on a different decision can be off-topic even when it shares vocabulary or a general subject. The input is the motion or debate question and a single turn. This setup omits other speakers' turns for every method.

## Synthetic challenge

`challenge.txt` contains 200 newly authored motion–turn pairs from 20 distinct policy motions, with 100 intended relevant and 100 intended off-topic. The 6 development motions contain 60 pairs and the 14 test motions contain 140 pairs. Each motion has one relevant example in each of five categories (deliberately direct wording, indirect wording with low overlap, synonyms, morphological variation, and indirect considerations), one clearly unrelated example, two misleading keyword examples and two difficult same-domain examples. Authors assigned categories qualitatively before scoring, so category names describe intended phenomena. Even within a category, a particular case may involve more than one phenomenon.

The author recorded the intended label and a rationale for each example before model scoring. The experiment does a global exact check on normalized argument tokens and flags any pair with token four-gram Jaccard similarity of at least 0.50. These checks catch literal duplicates and substantially reused phrasing. Similar themes and synonyms can still occur across disjoint motions. No example was written to a numerical similarity cutoff. The labels are synthetic and have zero independent verifications.

For independent review, give each reviewer a copy of [HUMAN_LABEL_VERIFICATION.csv](HUMAN_LABEL_VERIFICATION.csv) without access to predictions or author labels. It uses opaque review IDs, is shuffled with seed 42 and omits intended labels and categories. Enter `relevant`, `off_topic`, or `uncertain`, a short reason, and a pseudonymous reviewer ID. Ideally use two independent reviewers and adjudicate disputes. Preserve the original CSV and report agreement, adjudicated coverage, and results on the independently reviewed labels as a distinct evaluation. The exact motion/text pair is the join key with the predictions CSV. A rerun regenerates the blank template in its output directory.

## Touché 2020 v3 benchmark

The public comparison uses Touché 2020 v3 question titles, argument-passage bodies and explicit human relevance judgments. Grade 0 maps to `off_topic`, and grades 1 and 2 map to `relevant`. Untested pairs and any other grades are excluded. Grade 1 permits tangential material under some topic-specific assessment instructions. This makes the public proxy broader than the synthetic policy decision criterion. Both labels come from the original benchmark assessors or the v3 post-hoc human judgments. The project did not commission fresh annotations. [Dataset and CC BY-SA 4.0 license](https://huggingface.co/datasets/castorini/webis-touche2020-v3) · [Original task](https://touche.webis.de/clef20/touche20-web/argument-retrieval-for-controversial-questions.html) · [V3 study](https://arxiv.org/abs/2407.07790)

The script restricts passage bodies to 25–140 English-token matches for roughly turn-sized inputs. It considers topics with at least eight eligible judged passages per class, shuffles sorted topic IDs with seed 42, reserves the first six selected topics for development and targets up to five distinct passages per class per topic. Within each topic/class it shuffles sorted document IDs using the same seeded generator. It excludes reused source-document IDs (derived by stripping the final passage suffix) and text pairs flagged by the synthetic duplicate rule. Judgment text and title fields remain available through the source files. The CSV carries the source query and passage IDs, original grade and normalized passage text, redistributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Passage whitespace was normalized. Cite the Touché organizers, the args.me corpus authors, and the v3 study when reusing the evaluation data. [args.me corpus](https://webis.de/data/args-me-corpus.html)

UKP Sentential Argument Mining was considered. Its no-argument label can cover on-topic text that supplies no argument, so it would mix topicality with argumentativeness. IBM Argument Quality Ranking has topic and stance annotations and does not supply the required explicit off-topic judgments. Neither set contributed scored rows. [UKP corpus](https://publicpolicyargument.eu/apply-database/ukp-sentential-argument-mining-corpus/) · [IBM dataset](https://huggingface.co/datasets/ibm-research/argument_quality_ranking_30k)

## Why the previous evaluation contained two rows

The earlier turn ran the existing `run-nlp.mjs eval test` command to inspect and reproduce saved results. Its built-in `pilot-1` seed contains exactly two rows marked `test`, both synthetic. That turn did not prepare a new dataset or attempt a public data download. Licensing, model installation and data access were therefore untested as potential causes of the earlier result.

This run encountered a separate access issue. Default shell downloads failed with curl error 7 because the configured proxy at `127.0.0.1` could not accept connections. Approved HTTPS access retrieved Touché, LOGIC, IAM, WordNet, the English tagger and the MiniLM weights. The Stanford-hosted SNLI ZIP still timed out (curl error 28) on that route. The public Stanford NLP Hugging Face test mirror worked and provided the SNLI input.

## Reproduce on Windows

From the repository root, use Python 3.12 and Node.js 22.18 or newer. The initial fetch needs public internet access. Evaluation loads model files locally. The public corpus download is about 664 MB, plus about 91 MB for the pretrained weights and additional dependencies. Use `--device cpu` to force CPU, or install a CUDA-enabled PyTorch wheel matched to the local setup for GPU acceleration. CPU runs can change small timing and rounding details.

```powershell
py -3.12 -m venv evaluation/topic-relevance/.venv
$experimentPython = "evaluation/topic-relevance/.venv/Scripts/python.exe"
& $experimentPython -m pip install -r evaluation/topic-relevance/requirements.txt
& $experimentPython evaluation/topic-relevance/fetch_assets.py --public
& $experimentPython evaluation/topic-relevance/experiment.py --public evaluation/topic-relevance/.local/public
& $experimentPython evaluation/topic-relevance/components.py
```

For only the existing relevance rules and synthetic data, use `python evaluation/topic-relevance/experiment.py --methods A`. Use a separate `--out` folder to keep earlier CSVs and any completed human review template.

### Touché source SHA-256 values

| Downloaded file | SHA-256 |
|---|---|
| `touche-queries.jsonl` | `8658a223ac9ea050f0d37483dee7037c7c8854e58ce09d01d81a7d071d8caa0d` |
| `touche-qrels.tsv` | `e2268e1e3a753de46cf0ec9adaca9cc71e9cc2a5885035275c95b9f148561664` |
| `touche-corpus.jsonl` | `c30bb873a8c8562167037b965f1534d54edf60bf25fc447195236c1e22664fa5` |
