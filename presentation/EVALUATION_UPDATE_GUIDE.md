# Updating the evaluation slides

Slide 12 contains editable axis lines, labels and status text for H1–H4. H1–H3 have no participant results at delivery. H4 is deferred and the planned chart remains available if the study resumes. Slide 11 reports archived component and model runs.

## Generate a report from consented records

1. Review [the study plan](../docs/HUMAN_EVALUATION.md) and [candidate handoff](../docs/STUDY_RUN.md). Keep the private consent ledger and participant records in the designated study storage. Use the reviewed candidate archive and the same IDs that were assigned to reviewers.
2. Supply the allowlisted response array to the study analyzer from the repository root. Put the response and report paths in private storage.

```powershell
npm.cmd run --silent study:analyze -- "X:/private-study/responses.json" evaluation/results/model-candidates-1-reviewed.jsonl |
    Set-Content -Encoding utf8 "X:/private-study/human-report.json"
```

3. Verify each result’s denominator, actual participants and language coverage. Preserve the distinction between an item pair, an individual rating, a participant and a match. Treat translated variants as related observations. A missing value stays pending.

## Replace the charts on slide 12

In PowerPoint, open slide **12** and use **Home → Select → Selection Pane**. For an available study, remove its empty plot axes, axis labels and **Pending data** text. Leave the card, title and study description in place. Insert an editable chart inside the dark plot region and replace the planned sample label with collected sample information. Use the table below to populate **Chart Design → Edit Data**.

| Study | Editable chart and data | Label alongside the chart |
| --- | --- | --- |
| H1 | For a scatter, use mean human total on X and the AI total on Y, each out of 25, one point per matched argument. Derive paired totals using the same complete-case aggregation as `human-metrics.mjs`. If you only have the analyzer’s summary, use a one-bar error chart with `H1.meanAbsoluteError` on a 0–25 axis. | `H1.matchedPairs`, `H1.matchedArguments`, `H1.spearman`, `H1.winnerAgreement`. Say explicitly that ties are included. |
| H2 | Use a three-category bar chart of `H2.hybrid`, `H2.llmOnly` and `H2.ties`. The y-axis is count. The analyzer maps the blinded preference to the arm. | Number of raters, complete comparisons and missing preferences. If you report a non-tied preference rate, give its separate denominator. |
| H3 | Use a horizontal chart with `H3.ratings.entertaining`, `challenging`, `fair`, `satisfied` and `replay`. Plot the returned means on the 1–5 response scale. | Give the per-item counts, `H3.sessions`, and `H3.finished`. Describe pre/post changes with the paired counts from `H3.changes`. |
| H4, if resumed | Compare verifiable accuracy and citation correctness by arm. Show the numerator and denominator for each measure. Mark an arm with no assessed links unavailable. | Count verified claims, uncertain claims and assessed links separately. The archived Recall@5 measures reference coverage. |

Update the slide 12 heading and notes only for completed studies. On slide 15, replace **Human-evaluation findings pending** with a sentence giving the actual main result and denominator. Update appendix A07 with collection dates, actual coverage and any departures from the planned protocol.

PowerPoint edits persist in the saved deck. To build a new deck from source later, also update `human_slide()`, `conclusion()` and the relevant appendix section in [generate_presentation.py](source/generate_presentation.py). Keep the corresponding [speaker script](PRESENTATION_SCRIPT.md) in sync. Re-export the PDF from PowerPoint after a manual edit or rerun the source generator after a source edit.
