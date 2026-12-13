# RageBait final human evaluation report

Nine reviewers submitted **90 valid ratings of 30 English argument pairs**, with three reviewers per pair. On the prespecified comparison, the baseline judge and the NLP-assisted judge each matched the human majority on **8/29 pairs (27.6%)**. The assisted judge's ratings had modestly lower absolute error, while its outcome agreement stayed the same. The earlier six-person playtest documented usability and dialogue failures. It supplies case evidence about gameplay and no standardized satisfaction or learning outcomes.

## Participants, material and coverage

| Activity | People in available records | Valid observations | Incomplete or missing |
| --- | ---: | --- | --- |
| Argument-quality pilot (H1-related) | 9 coded reviewers | 9 files, 10 rows each. 90/90 consented rows passed import. Three scores-and-choice records for each of 30 pairs, 180 argument ratings and 900 criterion ratings. | 0 rejected rows, 0 nonconsenting rows, 0 incomplete pairs. A complete pair had three responses even if its votes split. Forty-four explanations consisted only of a dash. |
| Original H1 | 0 recovered | No completed original forms. Three English items were reused in the revised pilot and count only within that pilot. | Original study completion and attrition unavailable. |
| H2 | 0 recovered | 30 matched generated candidates exist. Zero recovered human comparisons. | Recruitment, started forms and missingness unavailable. |
| H3 | 0 structured, 6 in the first informal playtest | One documented Malay Scholar match, one separately displayed Malay Round 5 exchange of unknown overlap and four recorded follow-up observations. | No linked pre/post forms, complete match inventory, issue counts by participant or follow-up roster. |
| H4 | 0 recovered | 30 matched retrieval inputs exist. Zero recovered claim or citation annotations. | Recruitment, started forms and missingness unavailable. |

The unique project-wide human count is unknown because overlap between reviewers, original players and follow-up contributors is unknown. The pilot used English text packets, without playing a mode. For the model comparison, the runner configured English Debater and timed scoring. The informal playtest directly documents Malay and an earlier Scholar build, with no established human coverage of English or Korean gameplay or of the other two modes. English, Korean and Malay technical outputs do not add participants. The follow-up language and mode are unknown. Sources include the [packet generator](evaluation/argument-quality/materials.mjs), [original forms](docs/HUMAN_EVALUATION.md), [playtest source](presentation/source/playtest.py) and [follow-up record](README.md#follow-up-playtest-feedback).

## H1–H4 questions, methods and endpoints

| Evaluation | Research question and hypothesis | Material, tasks and scale | Scoring and success criterion | Actual evidence and classification |
| --- | --- | --- | --- | --- |
| **H1 · AI judge reliability** | Can AI scores and winners reproduce independent assessments? This validates the five-criterion judge and addresses the distinction between detecting faults and assessing overall quality. | Original form shows motion, prior context and Agree/Disagree text, hides AI scores and excludes participants' own matches. Five scores per side on 1–5, with optional notes. The executed pilot used blinded A/B packets, the same rubric, and added an explicit stronger-or-equal choice and a brief explanation. | Original analyzer ranks the means of the five scores and derives a winner from the mean ratings, allowing ties. Planning targets were ≥75% winner agreement and Spearman ≥0.70. The revised pilot prespecified explicit human majority agreement and a positive C-minus-B effect, with MAE and Spearman secondary. Paper targets are historical reference points under a different endpoint. | **Not supported in the revised pilot.** Both models obtained 8/29 exact majority agreement. Post-cap Spearman was 0.228/0.242. Original-endpoint compatibility results also fall short. No claim about completion of original H1. |
| **H2 · Counterargument quality** | Does structured analysis improve the generated rebuttal? This tests the opponent generator's use of claim/reason extraction and prior debate context. | Matched replies address the same last turn from the same side, with matched Qwen3, context, decoding and retrieval off. Planned blinded A/B order. Score Logic, Relevance, Counterargument, Context, Naturalness and Persuasiveness, each 1–5, then pick A/B/Equal. | Decode order back to condition. Compute hybrid share among non-tied valid preferences and hybrid minus LLM-only difference in six-item means among fully scored matched observations. Historical target ≥60% non-tied hybrid preference and higher mean quality. | **Inconclusive.** Thirty matched outputs, no blind ratings, no quality or preference estimate. |
| **H3 · User experience** | Is a complete match enjoyable and satisfying, and how do comfort and emotions change? This tests the interaction, perceived fairness and perceived practice value. | Planned one complete match per person, 15–20 participants. Four paired 1–5 items for comfort, frustration, anger and relaxation. Post-only 1–5 items for entertainment, comfort expressing opinions, feeling understood, challenge, scoring fairness, special moves if available, satisfaction, practice value and replay. Record language, mode, motion, intensity, engine/build and completion. Open feedback. | Compare post minus pre within the same participant/session and only when both item values exist. Summarize nonmissing post scores and retain incomplete sessions for attrition. Historical target ≥3.5/5 on both entertainment and satisfaction. | **Inconclusive.** Six-person informal playtest plus follow-up uncovered issues. Zero recovered structured sessions and no paired or post-only rating metrics. |
| **H4 · Knowledge retrieval reliability** | Does adding RAG raise factual accuracy and lower unsupported claims? This tests evidence retrieval and whether citations support generated statements. | Matched on/off hybrid responses, blinded order and supplied references. Mark factual claims as Supported/Contradicted/Unclear and each citation Supports/Does not support/Unavailable. Rate response relevance 1–5. | Implemented analyzer uses supported ÷ (supported + contradicted) for assessed-claim accuracy, (contradicted + unclear) ÷ all labelled claims for unsupported rate, supporting ÷ checked links for citation correctness and linked ÷ labelled claims for coverage. Unavailable links are excluded from correctness and counted separately. Success requires better factual accuracy and fewer unsupported claims with RAG. | **Inconclusive.** Curated reference retrieval reached 30/30 with 33 emitted citations. Zero checked links or factual annotations means no correctness estimate. |

The official thresholds and former assignment plans are in the [master specification](RageBait_Master_Specification.md#7-evaluation-plan). The executable denominator and missing-value rules are in [human-metrics.mjs](evaluation/analysis_scripts/human-metrics.mjs). Question wording is available in [H1](evaluation/questionnaires/H1.md), [H2](evaluation/questionnaires/H2.md), [H3](evaluation/questionnaires/H3.md), and [H4](evaluation/questionnaires/H4.md).

### Actual pilot procedure

The revised design froze 30 motions across six five-pair categories, with 27 authored pairs and three archived English H1 pairs. Packets present the motion, relevant supplied facts/excerpts, any earlier utterances, and each side's argument. This includes fictional facts where specified. Display order was counterbalanced (45 AD and 45 DA assignments), keeping original Agree-first chronology and speaker identity. Each pair was shown in one order to two of its three reviewers and the alternate order to the third. The offline packet instructed reviewers to work independently, practise on an excluded example, judge merits regardless of their own stance, and return a consented CSV. It hid scores, model conditions and author directions. The study records show assignment compliance. Reviewer behavior, expertise, adherence to independence instructions and actual time spent were not independently observed.

The same 1–5 anchors apply across Logic (does the conclusion follow), Counterargument (does it address the strongest available opposition, with 3 if no opposing point was available), Relevance (motion engagement), Consistency (fit with earlier statements/stance, allowing justified change), and Support (grounds appropriate to claim type). The pilot asks for the stronger argument independently of the total. It uses three ratings per pair and majority of explicit choices, including an explicit equal category. The original H1 form instead derives a winner from numerical scores. On this pilot, a reviewer's explicit choice matched their own higher total or equal totals in **85/90** rows. This difference matters when benchmarking the judge. [Frozen design](ARGUMENT_QUALITY_EXPERIMENT_DESIGN.md) · [Actual instructions](evaluation/argument-quality/instructions.md)

## Exact human results

These descriptive statistics pool the two arguments rated in each of 90 valid rows. Each criterion has 180 values. Mean is sum ÷ 180, median is the mean of sorted positions 90 and 91, and sample SD uses divisor 179. The counts in the five score columns each sum to 180 per row. Bands are descriptive strength ratings, not satisfaction or sentiment. Low is 1–2, middle is 3, and high is 4–5. Divide each band count by 180.

| Item | Mean | Median | Sample SD | 1 | 2 | 3 | 4 | 5 | Low / middle / high |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| Logic | 4.317 | 5 | 1.049 | 7 | 9 | 10 | 48 | 106 | 8.9% / 5.6% / 85.6% |
| Counterargument | 3.633 | 4 | 1.157 | 12 | 16 | 45 | 60 | 47 | 15.6% / 25.0% / 59.4% |
| Relevance | 4.078 | 4 | 1.121 | 11 | 9 | 13 | 69 | 78 | 11.1% / 7.2% / 81.7% |
| Consistency | 4.061 | 4 | 1.224 | 16 | 7 | 12 | 60 | 85 | 12.8% / 6.7% / 80.6% |
| Support | 3.917 | 4 | 1.290 | 15 | 16 | 19 | 49 | 81 | 17.2% / 10.6% / 72.2% |
| Five-score total, 5–25 | 20.006 | 21 | 4.767 | — | — | — | — | — | Full 5–25 distribution in the CSV |

| Outcome | Agree | Disagree | Equal | Split | Denominator |
| --- | ---: | ---: | ---: | ---: | ---: |
| Individual explicit choices | 37 (41.1%) | 46 (51.1%) | 7 (7.8%) | — | 90 choices |
| Pair-level outcomes | 14 (46.7%) | 14 (46.7%) | 1 (3.3%) | 1 (3.3%) | 30 pairs |

Exact inter-rater agreement was **57/90 (63.3%)**, counting matching explicit choices for the three reviewer dyads per pair and including equal judgments. Dyads from the same pair share reviewers and some reviewers rate many pairs. This is a descriptive observed agreement, with no independent-dyad confidence interval. No H2–H4 means, medians, SDs, sentiment distributions, subscale estimates or per-mode satisfaction scores are estimable from the recovered material. [Aggregate data and score distributions](FINAL_EVALUATION_RESULTS.csv)

## Human judgment versus AI

| Metric | A · fault count | B · baseline judge | C · NLP-assisted judge |
| --- | ---: | ---: | ---: |
| Primary AD exact majority agreement, post-cap | 9/29 (31.0%) | 8/29 (27.6%) | 8/29 (27.6%) |
| Primary AD exact majority agreement, raw | — | 8/29 | 8/29 |
| Secondary DA exact majority agreement, post-cap | — | 9/29 (31.0%) | 8/29 (27.6%) |
| AD rubric MAE, raw / post-cap (1–5) | — | 1.259 / 1.259 | 1.181 / 1.194 |
| AD total MAE, raw / post-cap (5–25) | — | 5.939 / 5.939 | 5.606 / 5.672 |
| AD Spearman, raw / post-cap | — | 0.228 / 0.228 | 0.238 / 0.242 |
| DA post-cap rubric MAE / total MAE / Spearman | — | 1.374 / 6.572 / 0.205 | 1.163 / 5.506 / 0.360 |
| Prespecified RQ2 clear/relevant subset, AD | 1/7 | 1/7 | 1/7 |

Agreement is the fraction of judge predictions exactly matching Agree/Disagree/Equal majority, among the 29 non-split pairs with both arms complete. The one majority Equal counts. The other pair had one of each vote and stays in all score comparisons. AD displays Agree first, while DA displays Disagree first without changing the chronology. A outputs a preference only and has no score correlation or MAE. B/C agreement has a 95% Wilson interval of 14.7%–45.7% for each. The paired C-minus-B difference was 0.0 percentage points (2,000 pair resamples, 95% percentile interval −20.7 to +17.2 pp). This interval permits meaningful effects in either direction. Equality of observed rates does not establish equivalence.

Average the three human criteria per argument first. Rubric MAE averages 300 absolute differences, per-criterion MAE uses 60 and total MAE uses 60 absolute differences between five-score sums. Spearman is Pearson correlation of average-tied ranks of those 60 totals. Post-cap MAE across **Logic, Counterargument, Relevance, Consistency, Support** was **1.322, 1.100, 1.133, 1.261, 1.478** for B and **1.422, 0.911, 1.194, 1.283, 1.161** for C. Post-cap AD total MAE fell by 0.267 points. Post-cap Spearman had pair-bootstrap 95% intervals of −0.038 to 0.474 (B) and −0.070 to 0.484 (C). Positive point estimates indicate weak monotonic alignment in these data. They do not establish what rubric weight or criterion caused a specific judgment. Raw and capped results, intervals, category counts and confusion cells are in the [aggregate CSV](FINAL_EVALUATION_RESULTS.csv).

Exploratory AD exact matches by stratum (B vs C) were Logic 1/5 vs 0/5, Support 2/5 vs 2/5, Rebuttal 1/5 vs 1/5, Relevance 1/5 vs 3/5, Consistency 0/5 vs 1/5, Fallacy/Persuasiveness 3/4 vs 1/4. These are small-sample **whole-pair decisions**. There is no human-labelled taxonomy for verifying which detector or explanation identified the same weakness. The compatibility analyzer derives winners from rubric totals rather than explicit choices. On the same pilot, it gives B **9/30**, C **7/30** and Spearman **0.225/0.253**. This sensitivity check uses the original aggregation style and does not replace the prespecified reference. [Analyzer](evaluation/argument-quality/analyze.mjs) · [Compatibility analyzer](evaluation/analysis_scripts/human-metrics.mjs)

| Evidence domain | What the evidence establishes | What remains open |
| --- | --- | --- |
| A. NLP detection | Small synthetic checks test specific detector paths and show concrete errors. | Human/AI agreement about the exact fallacy, contradiction, relevance failure or weakness span needs independent label-and-span annotations. Ratings and volunteered comments cannot supply detector ground truth. |
| B. Overall argument quality | The rubric rates separate qualities, and the blinded pilot measures how often scores and preferences align with reviewers. Observed ranking alignment is weak, with no measured primary agreement gain. | Accuracy on authentic gameplay, broad topics or other languages, and which weights or anchors best track judgment. |
| C. Competitive fairness | Historical missing-reply and equal-score reports show situations players can experience. The game has a defined points tiebreak in competitive timed modes. | Balance, fairness across sides/start positions, mode difficulty and handling of invalid rounds at scale require versioned matches and human judgments. |
| D. Experience and satisfaction | Qualitative issues guide fixes. | Satisfaction, entertainment, accessibility, replay and skill improvement each need direct measurement. A self-reported practice benefit would still differ from demonstrated learning. |

## Written feedback and modes

### Blinded rating explanations

All 90 fields were reviewed. Forty-four dashes were coded as placeholders. The other 46 were manually coded once with multiple themes permitted. Counts refer to explanation rows and divide by 46, with no reviewer prevalence interpretation. The paraphrases preserve meaning without publishing participant wording. The same row can identify strong reasoning and weak support, for example.

| Theme | Rows | Anonymized paraphrase |
| --- | ---: | --- |
| Reasoning / internal logic | 12/46 | The argument based on reasoning seemed stronger than the appeal to emotion. |
| Support, specificity or examples | 10/46 | A relatable example made the point clearer. Another response needed stronger grounds. |
| Engagement with the motion | 8/46 | One side was more responsive to the actual proposition even though both arguments seemed weak. |
| Alternatives and trade-offs | 8/46 | The better answer offered another way to solve the same problem. |
| Wording and motion clarity | 7/46 | The cinema membership proposition and both answers left important questions open. |
| Preference or value assumptions | 6/46 | An answer aligned with the reviewer's preferences. Another comment distinguished practical benefits from ideals. |
| Broad appraisal or little explanation | 6/46 | One answer was simply described as more convincing, without identifying a specific weakness. |
| Stance and consistency | 3/46 | An argument reversed its own previous position. |

Reviewers could favor a position for personal fit despite instructions to judge merits independently. AQ-12 offers contrasting evaluations on the same pair: one reviewer found both rationales equally sound, another found both difficult to understand. On AQ-14, two reviewers preferred the default-subtitles case and one preferred the alternative on accessibility grounds. This is evidence of differing readings and priorities, not a measure of gameplay enjoyment. The single coding pass has no independent coder reliability estimate.

### Gameplay feedback

| Category | Recovered observation and frequency |
| --- | --- |
| Positive experiences / entertainment / educational value | A player used a POI to challenge repetition (one visible incident). An adversarial online-commenter comparison (one follow-up item) can signal a recognizable style. Its valence, player enjoyment and learning are unmeasured. |
| Negative experiences and AI response quality | One documented missing-reply match with three visible affected rounds, one visible Round 5 repetition complaint, and one follow-up incident of misattributed quoted speech. The initial group summary also describes repetition and confusing wording, with unknown mention counts. An incident can appear in both a summary and a screenshot. |
| NLP accuracy and argument evaluation | A player said the AI took its own quoted love claim as the player's claim (one report). This concerns speaker grounding. No playtest detector labels or independent quality scores were collected. |
| Balance and competitive fairness | One earlier custom-motion match finished 78–0 with repeated missing replies. One follow-up described an AI win on equal scores and expressed a preference for a draw. Each refers to a case, not a rate or bias estimate. |
| UI and pacing | Initial summary flags confusing wording, some motions and time waiting, with count unknown. One follow-up asks what the results' argument summaries mean. |
| Suggested improvements | Suggestions include clearer topic framing, letting users skip a POI, optional continuous debates, preserving ownership of quotes and displaying draws. No preference counts were recovered. |

The four follow-up items cover attribution, the summaries label, tone and equal-score handling. The source does not establish whether these were four different people. Preserve the anonymity of screenshot participants and use paraphrased dialogue in shareable materials. [Earlier playtest and screenshots](RageBait_Human_Evaluation_Report.md#4-qualitative-results) · [Follow-up](README.md#follow-up-playtest-feedback)

| Current mode | Intended outcome and observed implementation | Human evidence for that purpose |
| --- | --- | --- |
| Keyboard Warrior | Provocative competitive opponent, with occasional deliberate fallacy policy. Tests should measure recognizable tactics, challenge validity, argument-focused tone and fair competitive outcomes. | No mode-attributed human records. A netizen-like tone report has unknown mode and unknown valence. |
| Debater | Civil, persuasive, logic-oriented rebuttals and points wins in public timed play. Tests should measure engagement and fair challenge level. | Offline arguments used the model's Debater configuration. Humans rated fixed text and did not test this mode as a gameplay condition. |
| Scholar | Respectful, evidence-oriented discussion with round analysis, ending in a motion synthesis with no winner. Fixture fallback shows key points. Live synthesis can integrate both sides and pose a follow-up question. | The earlier Malay Scholar session shows a scored result and availability failures. It predates the no-winner conclusion. No participant rated current synthesis completeness, usefulness or absence of unwanted winner framing. |

Current public play uses presets, including pets, love and localized proverbs, with five timed rounds and a No POI path. Competitive timed modes use total points and a tiebreak. The study route retains legacy motions and competitive HP rules, while Scholar on that route also concludes by synthesis. The archived mode generation check gives 4/4, 1/4 and 0/4 accepted outputs with zero human mode ratings. It cannot establish current mode differentiation. [Mode policies](src/debate-modes.ts) · [Match rules](src/game.ts) · [Current app](README.md) · [Archived mode output](evaluation/results/debate-modes.json)

## Failure cases and priorities

The AQ examples below identify fixed inputs by ID and paraphrase their arguments. Human judgments are explicit votes. Explanations in the last column are hypotheses or targeted tests unless the row states an observed rubric score or source behavior. The data do not supply human root-cause labels.

| Case and argument or interaction | System result | Human judgment | Explanation and testable improvement |
| --- | --- | --- | --- |
| **AQ-02, quiet café seating.** Agree offers a dedicated quiet area. Disagree argues sound carries in a shared room and proposes quiet hours. | A, B and C all tie in AD. B and C both score 15–15. | 3/3 Disagree. Reviewers discussed fit with café activity and confusion about the scope of the proposal. | The fault count offers little separation between plausible claims. For the rubric, test whether a counterargument anchor rewards explaining why the proposed mechanism fails and supplying a feasible alternative. |
| **AQ-07, attendance form.** Agree uses the stipulated 40 readable digital entries vs 35 paper entries and addresses access with a shared tablet. Disagree cites familiarity and anticipated errors. | A ties. B scores 14–15 and gives Agree Support 2 vs Disagree 3. C scores 15–15. | 2 Agree, 1 Equal. One comment favors the more detailed argument and another asks for simpler wording. | The observed support ordering misses the distinction the authors intended. Test an explicit marker for stipulated evidence, matched arguments with and without that evidence, and correctness of claim-to-evidence attribution. |
| **AQ-21, overnight guest parking.** Agree changes from never allowing use of resident spaces to always allowing it when the lot appears empty. Disagree preserves a permit policy for unassigned spaces. | A ties. B and C tie at 13–13 and 15–15. Both assign Consistency 3 to each side. | 3/3 Disagree. One explanation explicitly identifies the contradiction. | Test whether matching earlier and later claims on entity, ownership and conditions with quoted linked spans improves detection of reversals without penalizing justified changes. |
| **AQ-19, overnight tool lending.** Agree discusses a noticeboard for hobby groups. Disagree describes morning tool shortages and a lending plan. | A and C choose Disagree. C gives 15–17. B ties at 15–15. | 3/3 Disagree. The rationale includes fit to the motion. | Shows a case where assistance aligned with the human choice and the baseline tied. Use paraphrase and hard-negative controls to distinguish broader topical cues from a single lucky separation. |
| **Live audit, pets companionship.** A broad preference for cats faces a dog-walking hypothetical with a concrete criterion and warrant. | Actual timed Debater diagnostic 13–13, both Support 1. Model explanation recognized the more specific example and called both unsupported for lack of sources. | No independent human rating for this exchange. The evaluator audit observed a possible failure to credit hypothetical reasoning. | Distinguish hypothetical warrants from factual assertions and supply examples of each in the rubric. Add independent ratings on controlled factual, subjective and hypothetical pairs. |
| **Historical Malay custom motion.** A player debated restaurant work allocation. Multiple AI turns visibly returned no reply. | 78–0 with at least three missing replies visible. | Testers flagged response availability. No human score or fairness distribution. | Failure cause is unknown. Validate timeout, invalid-output and retry paths with logged failures in Malay, and report completion plus how missing responses affect competitive results. |
| **Follow-up love motion.** Player quoted the AI's point that loving someone can benefit you and responded to it. | AI reportedly took the quoted point as the player's stance. | Player identified wrong speaker ownership. Original exchange log and structured labels unavailable. | Test explicit quoted-speaker references and turn IDs, including quotes without punctuation and deliberate contrast, with blind sentence-level attribution and rebuttal ratings. |
| **Historical Round 5 POI and equal score.** Player asked for less repetition. Separately, a player reported an AI win on a tied score. | POI screenshot shows the immediate reply, not its full history. A competitive timed tiebreak is consistent with the second report, whose tiebreak log is missing. | Repetition complaint and preference for a draw, one documented item each. | Measure turn-level novelty while keeping valid reiteration. Separately test draw versus tiebreak expectations and report match-level fairness under a frozen build. |

Sources include the [frozen argument text](evaluation/argument-quality/pairs.json), [model log](evaluation/results/argument-quality/full.jsonl), [live diagnostic](FINAL_PRESENTATION_AUDIT.md#actual-one-exchange-diagnostic), [first playtest](presentation/source/playtest.py) and [follow-up](README.md#follow-up-playtest-feedback).

## Research conclusion, limitations and next experiments

The strongest NLP contribution is the implemented and tested separation of argument mining, structured rebuttal generation, independent rubric judging and curated retrieval, plus a controlled test of whether the same judge benefits from NLP signals. The pilot shows how those signals change judging and supplies evidence **against claiming a measured preference-agreement gain**. The biggest weakness is the gap between judge output and a small, subjective reference sample. Expert status and recruitment characteristics are unknown. Most pairs are authored and English only. The intended stronger argument is longer on 22/24 annotated pairs, and the one padding probe cannot control this confound. Reviewers and scores are clustered, human agreement is moderate descriptively, and broad confidence intervals limit comparative claims. AD/DA reverses presentation, not the order of utterance. Both conditions use one small quantized model with one rubric. A is a fault heuristic rather than a strong semantic ranker, and no external judge or expert baseline was included.

The evidence supports feasibility of interactive debate, explainable rubric feedback and a controlled ranking experiment. It does not establish accurate general argument evaluation, product-wide fairness, enjoyment, gains in debating skill, current Scholar effectiveness or comparative language quality. The version mismatch is especially material for Scholar. A mode that ends with a synthesis should be evaluated for coverage and accurate attribution of opposing positions, treatment of uncertainty and usefulness of its open question.

| Priority | Evidence and proposed change | Expected effect and validation |
| --- | --- | --- |
| 1. Improve argument-quality calibration | Low majority agreement, AQ-07 and the 13–13 hypothetical. Anchor claim types, evidence, rebuttal and neutral openings with contrastive examples. Isolate each prompt or cap change. | Better separation for valid reasoning with limited citations. Use a fresh, length-matched and stance-balanced holdout, enough independent reviewers, an expert-adjudicated subset and preregistered pairwise agreement and score error. Include both a tie-rate report and sensible simple baselines. |
| 2. Improve context grounding | AQ-21 and the reported quotation failure. Track earlier propositions, qualifiers, speaker IDs and quote ownership in analysis and prompts. | Fewer reversals missed or misattributed. Label quote attribution and contradictions separately on real and stress-test exchanges in all supported languages, plus blinded H2 judgments for generated replies. |
| 3. Make detector evaluation representative | Relevance missed both positives in fixtures and the consistency set contained no contradictions. Add relevant paraphrases, on-topic lexical negatives, explicit contradictions, hard neutral pairs and positive evidence spans. | More useful threshold calibration and label coverage. Freeze topic-disjoint evaluation and publish per-label precision, recall, F1 and missing coverage. |
| 4. Test failures and modes on current builds | Earlier 78–0 case, toy mode completion differences and uncovered Scholar synthesis. Instrument timeouts, retries, fallback and move ownership, then test mode-appropriate policies. | Reliable recovery and clearer behavioral differences. Use controlled failure injection, versioned gameplay in all languages, blind mode-adherence ratings and a distinct coverage/faithfulness rubric for Scholar. Report perceived fairness only for relevant competitive modes. |
| 5. Measure retrieval fidelity and experience directly | 33 citations without verification and no structured H3 outcomes. Collect H4 atomic labels and current-build H3 surveys; add a pre/post rated debate task with a comparison condition for learning claims. | Separate retrieval coverage from factual support, and perceived practice from skill gain. Cluster by participant and topic where applicable and publish denominators and missingness. |

## Evidence and reproducibility

The nine original downloads were read afresh and imported via [import-responses.mjs](evaluation/argument-quality/import-responses.mjs) against plan 9 and the frozen dataset. The normalized output exactly matched the previous private import. Running the [same analyzer](evaluation/argument-quality/analyze.mjs) in memory with the archived 166 outcomes reproduced the saved human summary exactly. The historical candidate summary's zero human coverage refers to that separate experiment. The offline results README predates the human import. Neither archive was treated as the current human-data inventory. Topic IDs used in case analysis identify research materials, and no response codes or raw essays are included in the deliverables.

| Metric family | Provenance and calculation status |
| --- | --- |
| Coverage, agreement, bootstrap, MAE and Spearman | Previously computed from the nine files and the [frozen model log](evaluation/results/argument-quality/full.jsonl), now independently reimported and recomputed with `analyze.mjs`. Per-order, raw/scored and category values exported in the [CSV](FINAL_EVALUATION_RESULTS.csv). |
| Rating frequency, mean, median, SD, explicit-vs-total match | Newly tallied from all consented rows in the verified import, using the formulas above. The scores and preferences of placeholder rows are included. |
| Qualitative explanations | Newly coded from the 46 non-dash rows, one reviewer of the text and non-exclusive themes. Original text remains private. |
| Gameplay feedback and coverage | Historical summary, screenshots and README. Counts available for documented cases and recorded observations. Participant-level frequency, full matching and per-mode estimates require consented raw notes/forms, session identifiers, mode language, build and completion. |
| Technical benchmarks | See the [technical report](FINAL_NLP_EXPERIMENT_REPORT.md) for archive sources, scripts, configurations and denominators. |

To reproduce the primary metrics using Node.js 22.18 or newer, point the importer at a private directory containing only the nine files and use fresh output paths. The second command uses the saved full run and does not run the model again.

```powershell
node evaluation/argument-quality/import-responses.mjs 9 <private-csv-directory> <fresh-responses.json>
node evaluation/argument-quality/analyze.mjs evaluation/results/argument-quality/full.jsonl <fresh-summary.json> <fresh-responses.json>
```
