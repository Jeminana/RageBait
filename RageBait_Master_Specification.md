# RageBait Master Specification

**NLP AI Bootcamp · v1.3 · 8 December 2026**

## 1. Product and research objectives

RageBait is a guest-access, single-player debate game. The player takes a position on a topic and debates an adaptive AI opponent over five rounds. An AI judge evaluates both sides, and the game translates the judgments into HP changes. The project tests whether structured NLP improves counterarguments, whether retrieval improves factual reliability, how closely AI judgments match human judgments, and how players experience the game.

**Product positioning.** Expression comes first, with entertainment a close second. RageBait is for people who have an opinion they want to get out and would enjoy someone pushing back on it. Its proposed selling point is a short, competitive match where the AI engages with what the player actually meant and the judge explains how their arguments affected HP. Curated motions help players who arrive without a take. Treat replay appeal and comfort expressing opinions as hypotheses to test in H3.

The MVP supports English, Korean and Malay. The demo includes one complete game, NLP simulations and a multilingual demonstration. Entertainment, comfort expressing opinions and debate practice are exploratory outcomes measured by H3.

**Status conventions.** Product decisions and all 12 experiments define the project scope. Implementation details marked *proposed* are working defaults. Items marked *open* require a decision or calibration. Evaluation sample sizes, schedule and thresholds are planning defaults. Results are pending.

## 2. Match rules

| Area | Confirmed behavior |
| --- | --- |
| Setup | Choose a topic, side, debate mode, language and compatible conversation intensity. |
| Stance | The player may arrive undecided, but must choose a side before Round 1. The AI takes the opposite side. Conditional or nuanced positions are allowed within the chosen side. A proposed setup aid shows a short summary of each side before the player commits. |
| Format | One player versus one AI opponent, five regular rounds, HP-only competition. |
| Scoring | The same argument-quality rubric applies to both sides in every mode. The engine applies HP damage from the score difference and any mode-specific penalties. |
| Turn actions | An argument, special move or item uses the actor’s turn. Each special move can be used once per match. The player starts with a fixed set of items. The AI can use special moves. Items are player-only. |
| Victory | The side with the higher remaining HP after the fifth round wins. An AI concession of the overall debate immediately awards victory to the player. A concession on an individual point leaves the match in progress. Equal HP triggers sudden death. |
| Last Stand | A final comeback opportunity triggers at 0 HP. Its exact effect and interaction with sudden death are open. |
| Opponent | Debate mode controls tone, argumentation strategy, evidence, retrieval and point concessions. Agree opens with a position and reason. |
| Presentation | Static player and AI avatars. |

**Proposed round flow.** Show the topic and confirm the opposing stances. The AI opens Round 1 by stating its position and giving a direct supporting reason, then the player gives the first rebuttal. Evaluate the exchanged arguments, resolve any actions and apply the result once. Display the judge's rationale and HP changes before advancing. Keep the transcript and action history available throughout the match.

**Open rules.** Confirm starting HP, score-to-damage formula, fallacy penalty size and interaction with rubric-based damage, item inventory and effects, the move roster and eligibility, Last Stand recovery and frequency, and sudden-death resolution when a tie persists. Store these in a versioned rules configuration. Publish the chosen rules before collecting H3 data. Proposed balancing approach is to simulate dominant, evenly matched, invalid-turn and special-move-heavy games before freezing the evaluation build.

### Debate modes and tone

| Mode | Argument strategy and learning objective | Regular-round penalties |
| --- | --- | --- |
| Keyboard Warrior | Uses competitive rhetoric, sarcasm and occasional deliberate fallacies to teach players to spot manipulation. It may use profanity aimed at the argument. Threats, discriminatory insults and targeted harassment are prohibited. | Validated call-outs and verified false evidence. |
| Debater | Uses civil, persuasive counterarguments. Challenges claims, premises and assumptions, using examples and acknowledging strong points. | Validated call-outs and verified false evidence. |
| Scholar | Uses professional, evidence-based reasoning and cites retrieved facts. Acknowledges uncertainty and concedes individual points when credible evidence contradicts them. | Judge-confirmed fallacies, verified false evidence and unsupported factual claims. |

Keyboard Warrior supports all three intensity presets. Debater supports Respectful and Casual. Scholar uses Respectful. `src/debate-modes.ts` is the versioned source for tone, concession, retrieval and gameplay policy. New play sends `debateMode`. Historical requests and study records still accept their original `difficulty` value with legacy behavior.

The migration reuses the fixture, Qwen3 engine, argument-analysis modules and retrieval catalog. New reports and consented study transcripts record the selected mode and its configuration version. Browser matches are held in memory, so there are no saved browser matches to convert. Historical H1–H4 materials and benchmark outputs retain their original inputs.

The matched Qwen3 pilot and its acceptance limitations are recorded in the [local opponent guide](docs/LOCAL_OPPONENT.md#local-qwen3-pilot-8-december-2026).

## 3. Judge and scoring

The judge scores both sides with five 1–5 criteria. Use the same criteria in H1 and in gameplay.

| Criterion | What the judge checks |
| --- | --- |
| Logical reasoning | The conclusion follows from the stated reasons. |
| Counterargument effectiveness | The response addresses the strongest relevant point from the other side. |
| Topic relevance | The argument contributes to the current debate. |
| Argument consistency | The argument is consistent with the speaker's position and previous claims. |
| Supporting reasoning and evidence | The support is appropriate for the claim type. |

Factual claims need verifiable support. Subjective arguments can earn full credit with coherent reasons and relevant examples. Hypothetical arguments are judged on their assumptions and internal logic. For mixed arguments, apply evidence requirements to factual premises. Score reasoning independently of sarcasm, agreement with the position, verbosity and language.

Generation and judging are separate calls. The judge detects fallacies in context and evaluates natural-language challenges against earlier opposing turns. Each challenge includes the challenged turn, exact target and challenge quotes, type, explanation, confidence and validity. A fallacy name alone does not earn a penalty. A valid call-out can target an earlier round. The engine applies 6 HP once per target turn and fallacy type, with the same rule for player and AI. Detected fallacies affect the shared rubric even when they incur no extra HP penalty.

Evidence assessment distinguishes support, uncertainty and direct contradiction. The model must cite an exact curated excerpt to report a verified contradiction. The engine applies 6 HP for a verified contradiction or 2 HP in Scholar for an unsupported factual claim. Final Stand resolves the match by argument quality and leaves HP unchanged. Stored round results keep quality, score damage and additional penalties visible.

## 4. NLP, retrieval and architecture

| Component | Implementation specification |
| --- | --- |
| Match engine | Owns turn order, round count, HP, spent moves, inventory, terminal conditions and replayable action events. |
| Argument mining | Extract the main claim, supporting premises and evidence spans. Represent unavailable fields explicitly. |
| Fallacy classification | Identify candidate fallacies and preserve the supporting text span. Keep the final label set open until annotation guidelines and sample coverage are reviewed. |
| Contradiction detection | Compare claims to the relevant earlier claims by the same speaker and surface the potentially conflicting spans. |
| Semantic relevance | Compare the response to the motion and the argument it addresses. Return a score or label plus the related context. |
| Argument type | Classify factual, subjective, hypothetical or mixed content for judging and retrieval. |
| Opponent | Use Qwen3 and structured NLP output to generate a targeted counterargument in the selected language. Preserve stance and tune tone and strategic choices through match settings. |
| Retrieval | Search the local knowledge base at match setup for relevant topic context. Retrieve again on demand when a turn depends on a specific factual claim. Use Wikipedia on demand alongside the local knowledge base. |
| Citation display | Associate factual claims with specific retrieved sources. Surface title and source link or local document reference next to the claim. If retrieval is unavailable or evidence is insufficient, qualify or omit the claim. |
| Fallback | Use an LLM fallback when a specialized module is unavailable or its output is invalid. Log the fallback. Keep it distinguishable from the dedicated LLM-only experimental condition. |

The search scope covers all topic categories except specialized medical and legal topics. Sensitive topics are allowed with an optional content warning. Topic selection still applies the same reasoning rubric across supported categories.

**Deployment.** Run locally on an NVIDIA GPU at zero paid API cost. Wikipedia lookup requires network access when used. Qwen3 is the shared base model for controlled comparisons. Exact checkpoint, quantization and available GPU memory are open. Use the available GPU to benchmark turn latency and memory before settling the model configuration.

**Proposed stack.** React, TypeScript and Vite for the browser UI, a Python/FastAPI backend and local model inference. The backend calls the NLP pipeline, retrieval service, opponent and judge. The browser renders validated match state and source metadata.

**Fine-tuning.** Prioritize fine-tuning for selected specialized NLP modules. Version the dataset and label definitions, freeze train/dev/test splits by topic or match, record the base checkpoint and training configuration, and evaluate on held-out examples. Record any modules that use existing models or fallback because of GPU, data or schedule constraints. Freeze the evaluated configuration before generating human-study samples.

## 5. Guest experience and MVP acceptance

- **Setup.** Start a match without an account. Enter a take or select a curated topic, then confirm a side. Select a supported language, debate mode and compatible intensity. Display the optional warning where applicable.
- **Battle.** Display the motion, both positions, HP, round, static avatars, transcript, active turn, legal actions and available items. Present source links alongside supported factual claims. Preserve inputs across recoverable request errors and ensure retries do not apply an HP update twice.
- **Results.** Show the winner, victory condition, final HP and judge breakdown. Allow the guest to begin a new match.
- **End-to-end tests.** Exercise AI opening, a five-round game, point concession and overall concession, a late-match Keyboard Warrior fallacy and equivalent fallacy damage for either speaker, equal-HP sudden death, the chosen Last Stand configuration, move and item restrictions, an unavailable retrieval source, and a model fallback. Run a smoke match or equivalent staged interaction in each language.

## 6. Experimental design

Use frozen input cases, versioned prompts and model settings, actual outputs and stable sample IDs. Use shared input sets across related experiments. Keep evaluation topics and paraphrases separate from training data. Log condition, language, fallback status and latency for each run. For comparisons, hold the checkpoint, input context and decoding settings fixed and vary the target component. Record missing examples, disagreements, language coverage and sample counts in every results table.

| ID | Experiment | Proposed measurement and comparison |
| --- | --- | --- |
| E1 | Logical fallacy classification | Macro F1, per-label precision/recall and confusion matrix on annotated cases, including no-fallacy examples. |
| E2 | Contradiction detection | Macro F1 on matched claim pairs, including consistent and unrelated or neutral pairs. |
| E3 | Semantic relevance detection | Macro F1 for relevant versus irrelevant responses using a threshold selected on development data. |
| E4 | Argument mining | Span F1 for claims, premises and evidence. Record missing-field and boundary errors. |
| E5 | Counterargument generation | Check valid output, language and stance adherence. Use blinded human quality ratings from H2 for effectiveness. |
| E6 | Multilingual processing | Report task performance and generation language adherence by English, Korean and Malay. Use parallel cases where feasible. |
| E7 | Hybrid NLP vs. LLM-only | Reuse H2 pairs and ratings. Report paired quality differences, preference, failure rate and latency. |
| E8 | Knowledge retrieval | Reuse H4 cases. Report Recall@5, factual accuracy, unsupported claims, citation support and latency. |
| H1 | AI judge reliability | Compare AI scores with independent human scores. |
| H2 | Counterargument quality | Compare hybrid and LLM-only responses in a blinded study. |
| H3 | User experience | Collect pre/post measures and feedback from one complete match. |
| H4 | Knowledge retrieval reliability | Compare hybrid NLP with and without RAG using human factual verification. |

Software tests and battle simulations are tracked separately from these 12 experiments.

## 7. Human evaluation protocol

Participation is voluntary. Retain research data only with explicit consent. Use anonymous participant IDs in analysis and keep identifying recruitment data separate. Recruit 15–20 general participants for H2/H3 and 3–5 judges or evaluators for H1/H4. Groups may overlap. Judges must not score their own gameplay arguments in H1. Budget approximately 20–30 minutes per general participant and verify the estimate in a pilot. Assign multilingual items to evaluators proficient in the relevant language and report actual coverage.

### H1 · AI judge reliability

Use 30 argument pairs scored independently by 3–5 human judges. Apply the same five criteria and evidence rules in Section 3 to each side. Hide AI scores from humans and average human scores by argument. Compute Spearman rank correlation, mean absolute error, winner agreement and human inter-rater agreement. Proposed calculation uses the mean of the five scores for each argument and a tie category for equal totals. Report the inter-rater statistic and sample count. Planning targets are Spearman ≥0.70 and winner agreement ≥75%.

### H2 · Counterargument quality

Generate 30 paired counterarguments from identical arguments and conversation contexts. Qwen3, knowledge access and decoding settings are shared. The hybrid condition adds structured NLP analysis. Randomize response order, hide system identities and assign approximately six pairs to each of 15–20 participants, spreading ratings across all pairs. Have participants rate both responses on logical strength, relevance, counterargument effectiveness, contextual understanding, naturalness and persuasiveness (1–5 each), then choose A, B or Equal. Report ties, paired mean quality differences and the percentage of non-tied votes favoring hybrid NLP. Planning target is at least 60% hybrid preference among non-tied votes plus higher average quality.

### H3 · User experience

Recruit 15–20 participants for one complete match each. Before setup, measure comfort expressing opinions and current frustration, anger and relaxation. Let the participant choose the topic, debate mode, language and intensity. After the match, repeat the emotion and comfort items on the same scales. Collect open feedback about suggestions, frustrations and encountered problems.

Rate the following statements from 1 (strongly disagree) to 5 (strongly agree).

1. The game was entertaining.
2. I felt comfortable expressing my opinions.
3. The AI understood my arguments.
4. The AI felt like a challenging opponent.
5. The HP and scoring system felt fair.
6. The special moves made the game more interesting.
7. I was satisfied with the overall experience.
8. The game helped me practise defending my opinions.
9. I would play RageBait again.

Report ratings, paired emotional changes including increases and decreases, and qualitative themes. Planning target is a mean of at least 3.5/5 for each of entertainment and satisfaction. Interpret findings as self-reported experience during the study.

### H4 · Knowledge retrieval reliability

Use 30 knowledge-dependent input arguments and 3–5 evaluators. Generate matched hybrid NLP responses with RAG enabled and disabled. Keep the base model, context and settings fixed. The enabled condition can retrieve from the local knowledge base and Wikipedia.

For each response, identify atomic verifiable claims. Check factual correctness against reference evidence and label whether each displayed citation supports its associated claim. Use pre-annotated relevant documents to measure Recall@5 for retrieval queries. Report factual accuracy (correct / verifiable claims), unsupported claim rate (claims without adequate support / verifiable claims), citation correctness (supporting claim–citation links / inspected links), counterargument relevance and response latency. Track citation coverage separately and report citation correctness as unavailable where a condition produces no citations. Planning target is higher factual accuracy and a lower unsupported claim rate with RAG.

## 8. Codex implementation checklist

Use ten days as the overall budget. Advance as soon as the current task's checks pass. Start independent work early, especially evaluation materials and recruitment. Record the test commands, observed outcomes and blockers before marking a task complete. Use deterministic fixtures for automated tests and real Qwen3 runs for model and demo verification. Codex owns implementation, tests and analysis scripts. The team handles recruitment, consent and human ratings.

### Task 1 · Set up the repository and local model

- [ ] Inspect the repo, reuse its conventions and document the setup, run and test commands. Configure local Qwen3 and a deterministic model fixture.
- [ ] Test clean startup, health checks, structured output validation and unavailable model handling. Verify the fixture suite runs without a GPU or network. Record the real GPU checkpoint, quantization, peak memory and turn latency.

### Task 2 · Build a playable guest match

- [ ] Implement guest setup, custom and curated motions, topic scope, optional warnings, side selection, AI opening, five rounds and results. Put the open Section 2 rules in a versioned configuration and document the chosen defaults.
- [ ] Implement HP, point and match concessions, sudden death, Last Stand, special moves and player-only items.
- [ ] Use fixtures to play a full match and start a new one. Test invalid turns, equal HP, persistent ties, 0 HP, move reuse, item restrictions and duplicate requests. Each accepted action changes state once.

### Task 3 · Prepare evaluation materials and recruitment

- [ ] Prepare stable IDs, annotation guidelines, topic- or match-disjoint splits, consent materials and H1–H4 forms using Section 7. Pilot forms and labels and start recruitment early.
- [ ] Test for missing labels, duplicate IDs and data split overlap. Verify blinded forms hide AI scores or condition identities where specified, and analysis exports exclude recruitment identifiers.

### Task 4 · Build structured argument analysis

- [ ] Implement fallacy classification, contradiction detection, semantic relevance, argument mining and claim typing. Version the datasets, thresholds and model settings. Prioritize selected modules for fine-tuning and record any limitations.
- [ ] Test no-fallacy, consistent, neutral, off-topic, mixed and missing-evidence cases, including span boundaries. Force invalid or unavailable module output and verify the LLM fallback is logged. Exercise E1–E4 metric scripts on fixtures.

### Task 5 · Integrate hybrid and LLM-only opponents

- [ ] Connect both Qwen3 generation conditions. Match checkpoint, context, decoding and knowledge access for H2/E7. Apply debate mode and intensity settings.
- [ ] Test whether responses address the player's argument, hold the AI's stance and use the selected language. Exercise repeated pressure for all difficulties, both concession types and a scenario with credible early Keyboard Warrior reasoning and a possible late fallacy.
- [ ] Verify condition flags, latency and fallback logging so comparison runs remain reproducible.

### Task 6 · Add retrieval and citations

- [ ] Search the local knowledge base at setup. Retrieve from local sources and Wikipedia on demand for factual turns. Display claim-linked sources and qualify or omit unsupported claims.
- [ ] Test setup retrieval, factual lookup triggers, a subjective turn, claim-to-source mapping, timeouts and empty results. Verify the match remains playable. Validate the matched RAG runner and Recall@5 and citation calculations on known fixtures.

### Task 7 · Integrate the judge, HP feedback and three languages

- [ ] Connect the separate judge to the rules engine. Show criterion scores, rationale and HP changes. Complete English, Korean and Malay handling across setup, battle and results.
- [ ] Test rubric score bounds and factual, subjective, hypothetical and mixed cases. Verify equal fallacy penalties for either speaker, model fallback, input preservation and safe retries.
- [ ] Run a full match, one smoke interaction per language and deterministic simulations for dominant, tied, invalid-turn and move-heavy games. Freeze the tested rules and build before H3.

### Task 8 · Run E1–E8 and generate study samples

- [ ] Freeze inputs, prompts and settings. Run E1–E4 on held-out data, generate results for E5–E8 and complete the human-dependent metrics after H2/H4 ratings arrive.
- [ ] Generate H1 argument pairs, randomized H2 output pairs and H4 with/without-RAG pairs. Check the Section 7 sample targets, stable IDs, matched conditions and multilingual coverage.
- [ ] Verify the analysis scripts reproduce metrics from saved inputs and expose missing records, denominators and fallback rates.

### Task 9 · Conduct and analyze H1–H4

- [ ] Collect independent H1 scores, blinded H2 ratings, H3 pre/post feedback after one complete match and H4 factual and citation judgments using Section 7.
- [ ] Validate analysis on ties, missing ratings, incomplete H3 pairs and zero citations. Report actual counts, language coverage, metrics and pending data. Retain only consented study data and use anonymous IDs in analysis.

### Task 10 · Run final regression tests and rehearse the demo

- [ ] Run the automated suite and verify a full match through the normal entry point with local Qwen3. Record actual commands, configuration and results.
- [ ] Rehearse one complete game, the NLP simulations and the multilingual demonstration. Verify citations, judgment feedback and recovery when retrieval is unavailable.
- [ ] Archive setup instructions, evaluation results and setbacks. List any incomplete tests or studies and their impact.

**Solo prioritization.** Finish one complete match with the judge and HP feedback first. Prioritize structured claim and reason extraction, the H2 pilot and multilingual demo checks. Record any deferred implementation or evaluation while retaining the full protocols.

## 9. Repository and handoff

| Path | Contents |
| --- | --- |
| `experiments/automated/` | `E1_fallacy`, `E2_contradiction`, `E3_relevance`, `E4_argument_mining`, `E5_counterargument`, `E6_multilingual`, `E7_baseline`, `E8_retrieval` |
| `experiments/human/` | `H1_judge_reliability`, `H2_counterargument_quality`, `H3_user_experience`, `H4_knowledge_retrieval` |
| `experiments/simulations/` | Reproducible battle and NLP scenarios, configurations and observed traces |
| `evaluation/` | `datasets`, `questionnaires`, `annotation_guidelines`, `anonymized_responses`, `analysis_scripts`, `results` |
| `docs/` | `EXPERIMENT_PLAN.md`, `HUMAN_EVALUATION.md`, `SIMULATION_PLAN.md`, `SETBACK_LOG.md`, `PRESENTATION_PLAN.md` |

Implementation prompts should reference this specification, the relevant experiment ID and the applicable acceptance checks. Preserve configuration versions, model outputs, consented anonymized ratings and analysis scripts. For each setback, record the observed issue, evidence, attempted fix and impact on the build or study. Freeze the demo build and verify that it plays a complete match, shows the NLP simulations and demonstrates all three languages.

**Source basis.** The attached *RageBait — Finalized Human Evaluation Methodology* defines the experiment scope. Earlier RageBait planning decisions supply the product rules, deployment and supported languages.
