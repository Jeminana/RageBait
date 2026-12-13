# Run the RageBait argument quality pilot

The participant task is independent argument rating. Participants do not need RageBait running, a model, an account, or an internet connection. The study design and metric definitions are in [ARGUMENT_QUALITY_EXPERIMENT_DESIGN.md](ARGUMENT_QUALITY_EXPERIMENT_DESIGN.md).

## 1. Choose one participant plan

| Eligible reviewers | Each reviews | Folder |
| ---: | ---: | --- |
| 3 | 30 pairs | `plan-3` |
| 6 | 15 pairs | `plan-6` |
| 9 | 10 pairs | `plan-9` |
| 15 | 6 pairs | `plan-15` |

1. Generate packets locally with the command below, then choose **one** folder within `evaluation/argument-quality/participant-materials/`. Use its `organizer-roster.csv` to assign one distinct code to each participant. Keep any private contact list separate from received CSVs.
2. Before distributing files, provide your contact and actual data access, retention and withdrawal terms. The packet contains a short consent statement and says to ask the organizer about retention. Use the same terms and protocol for everyone, and secure any required course approval.
3. Send **only that participant's `P-XXXXXXXX.html`** from the chosen folder. The file works offline and includes the instructions, rubric, consent, a practice item, and its assigned pairs. Send the matching `P-XXXXXXXX-template.csv` only as a fallback if they cannot use the HTML. Do not send the roster, frozen author data, intended directions, logs, or other participants' files.
4. Ask them to open the file in a browser, read the instructions, rate independently, click **Download responses as CSV**, and return it privately. Review explanations for identifying information before using excerpts. For the fallback CSV, the participant fills `consent` with `yes` if they agree, supplies ten integers, selects `A`, `B` or `Equal`, and enters a short explanation. They leave the code, pair, and display order unchanged. A withdrawn/nonconsenting reviewer does not need to send a file.
5. Use one file per reviewer and retain withdrawals outside the analysis. If someone drops out and you can recruit a replacement, reuse that slot only after removing the withdrawn responses and recording the replacement privately; the final analysis must include only one person per slot. Partial but consented review rows may be supplied using the CSV template; blanks without consent are ignored. Give the same packet order to the replacement.

Packet count: 33 HTML files across all four alternative plans, with a prefilled CSV for each and one generic response template. All plans give each pair three independent evaluations and contain 90 assignments. To regenerate the static files from the frozen dataset:

```powershell
node evaluation/argument-quality/materials.mjs
```

## 2. Collect private responses and analyze

Create `.ragebait-runtime/argument-quality/responses/` and save only the returned CSV files there. Use your chosen reviewer count in place of `6` below. Review consent and remove withdrawn records before import. The importer checks assignments, display order, duplicates, ratings, and choices. It rejects malformed consented rows, reports nonconsenting rows that were skipped, and never infers responses. It preserves free text in the local normalized file. The published summary contains aggregate measurements only.

```powershell
node evaluation/argument-quality/import-responses.mjs 6 .ragebait-runtime/argument-quality/responses .ragebait-runtime/argument-quality/responses.json
node evaluation/argument-quality/analyze.mjs evaluation/results/argument-quality/full.jsonl .ragebait-runtime/argument-quality/human-summary.json .ragebait-runtime/argument-quality/responses.json
```

The following optional compatibility export uses the existing H1 analyzer. It maps AQ-01 through AQ-30 to H1-101 through H1-130 within this study and strips free-text explanations from the export. The original H1 analyzer derives winners from mean rubric totals. Use the new analysis above for the primary endpoint, which uses explicit A/B/Equal consensus and includes split/incomplete tracking.

```powershell
node evaluation/argument-quality/import-responses.mjs 6 .ragebait-runtime/argument-quality/responses .ragebait-runtime/argument-quality/responses-v2.json .ragebait-runtime/argument-quality/legacy-H1.json
node evaluation/argument-quality/analyze.mjs evaluation/results/argument-quality/full.jsonl .ragebait-runtime/argument-quality/human-summary-v2.json .ragebait-runtime/argument-quality/responses-v2.json .ragebait-runtime/argument-quality/legacy-candidates
node evaluation/analysis_scripts/run-human.mjs .ragebait-runtime/argument-quality/legacy-H1.json .ragebait-runtime/argument-quality/legacy-candidates-B.jsonl
node evaluation/analysis_scripts/run-human.mjs .ragebait-runtime/argument-quality/legacy-H1.json .ragebait-runtime/argument-quality/legacy-candidates-C.jsonl
```

Imports use new filenames to prevent replacing a previously reviewed response set. Keep the originals and normalized files out of Git. If using another private storage path, replace the paths in the commands. Confirm that the raw and normalized files have appropriate access and retention settings for the project.

## 3. Reproduce the automated run

The runner uses Node.js 22.18 or later and the existing bundled Qwen3-4B Q4_K_M checkpoint/runtime in `.ragebait-runtime/`. Follow the [local model guide](docs/LOCAL_OPPONENT.md) if the runtime is missing. It verifies the GGUF SHA-256 and uses the same authenticated loopback llama.cpp service as the local game. For repeatability leave that model as the only endpoint serving on port 11435, and avoid playing the game or issuing other requests while benchmarking latency.

In the first terminal, if the model service is not running:

```powershell
npm.cmd run model:serve
```

In the second terminal, use new output names to reproduce the practice and frozen runs:

```powershell
node evaluation/argument-quality/run.mjs smoke evaluation/results/argument-quality/smoke-rerun.jsonl
node evaluation/argument-quality/run.mjs full evaluation/results/argument-quality/full-rerun.jsonl
node evaluation/argument-quality/analyze.mjs evaluation/results/argument-quality/full-rerun.jsonl evaluation/results/argument-quality/automated-summary-rerun.json
```

The smoke run has two practice pairs × B/C, plus Method A. The full run logs A for every pair, B and C for both display orders, six exact repeats per LLM method, and a separate practice length probe. It uses a single local model and typically needs tens of minutes. For a partial run, use the same output filename with `--resume`; completed rows (including recorded failures after their fixed retry) are retained and missing rows are appended. The manifest checks the dataset and judge-source digests. The `.lock` file prevents simultaneous writes. If a process was forcibly terminated, verify that it is no longer using the output before removing its orphan lock and resuming.

The automated summary is meaningful without human responses for timing, completion, order and repeatability only. Explicit consensus, MAE, Spearman, human agreement, and category-level correctness remain pending until authentic responses are imported. Use a fresh results file if rerunning after an interruption could affect latency.
