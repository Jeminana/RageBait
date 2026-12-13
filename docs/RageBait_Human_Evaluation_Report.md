# RageBait human evaluation for the final NLP presentation

This historical report describes the initial playtest. The [final human evaluation report](FINAL_HUMAN_EVALUATION_REPORT.md) covers the later blinded argument-quality pilot.

The completed human evaluation was an **informal qualitative playtest**. The December 11 summary records **six participants**. A later feedback set adds four observations, but the records do not link those comments to the first group, so a combined unique participant count cannot be calculated. The most actionable NLP finding was that the AI sometimes attributed a quoted claim to the wrong speaker. The planned H1–H4 studies and the archived technical experiments answer different questions. [December 11 summary](../presentation/source/playtest.py) · [Follow-up feedback](../README.md#follow-up-playtest-feedback) · [H1–H4 plan](HUMAN_EVALUATION.md)

## 1. Actual evaluation methodology

| Item | What the available record establishes |
| --- | --- |
| Participants | Six people in the December 11 informal playtest. The project owner mentioned another tester and later supplied four feedback points. The follow-up participant count and overlap with the first six have no independent participant record. |
| Evaluation objective | The feedback shows a practical aim of finding problems during ordinary play. It covered whether the opponent replied, responded to the right point, and produced an understandable exchange, along with whether the pacing, results screen, and decisions made sense to players. A prewritten objective for this actual playtest was not recovered. |
| Procedure and tasks | Participants played the game and gave open-ended feedback. Evidence shows a player entering Malay arguments on a restaurant-work custom motion and reviewing the final result. A separate screenshot shows a Round 5 Point of Information (POI) challenging repetition. The follow-up describes a player quoting the AI during the love motion. The same task sequence, duration, or match completion cannot be established for every participant. |
| Environment | The custom-motion screenshots show the Malay UI, **Cendekiawan** (Scholar), a timed five-round format, and a **Model setempat** (local model) badge on the results screen. The badge shows the configured engine class. The checkpoint, exact build, browser, device, hosting arrangement, and model settings used by that participant are unverified. |
| Feedback collection | A project summary and selected gameplay screenshots survive for December 11. The project owner supplied the follow-up comments in this conversation, and they were recorded in the README. The original collection channel, exact prompts, and whether all participants answered the same questions are unknown. The workspace copies of `.ragebait-runtime/feedback/`, `.ragebait-runtime/bug-reports/`, and `.ragebait-runtime/h3-transcripts/` contained zero files at inspection. Other machines or private storage may hold originals. |
| Languages and opponents | Malay and Scholar are directly visible in the custom-motion case. The Round 5 POI screenshot is in Malay and does not show the mode. The follow-up language and mode are unrecorded. Language options, live developer smoke tests, and the candidate corpus do not establish participant coverage of English, Korean, Debater, Keyboard Warrior, or intensity settings. |

Sources for this table are the [playtest summary](../presentation/source/playtest.py), [custom-motion arena](../presentation/assets/playtest/custom-motion-fallback.png), [custom-motion results](../presentation/assets/playtest/custom-motion-result.png), [Round 5 POI](../presentation/assets/playtest/repetition-poi.png), and [follow-up feedback](../README.md#follow-up-playtest-feedback).

### What H1–H4 originally planned

| Plan | Intended method | Status in the actual evaluation |
| --- | --- | --- |
| H1 · Judge reliability | Compare AI rubric scores with independent human ratings on 30 argument pairs, with 3–5 ratings per pair. | The playtest surfaced two decision-related issues. Independent ratings and agreement metrics were not collected in the available records. |
| H2 · Counterargument quality | Blind and randomize hybrid and LLM-only responses across 30 pairs, with 15–20 participants rating about six pairs each. | Testers commented on replies they encountered during play. No completed blind comparison or preference ratings were recovered. |
| H3 · Player experience | Collect paired pre/post surveys around one HP-format match per person, targeting 15–20 players. | The actual evidence consists of informal gameplay comments and screenshots. No paired surveys or linked completion records were recovered. |
| H4 · Retrieval reliability | Have 3–5 evaluators verify claims and citations across 30 inputs with retrieval on/off. | Deferred in the preparation materials. No completed human verification was recovered. |

The [human evaluation plan](HUMAN_EVALUATION.md) and [study run guide](STUDY_RUN.md) describe the intended protocol. The [H1](../evaluation/packets/H1-all-30.md) and [H2](../evaluation/packets/H2-all-30.md) reference sets, [evaluator tally sheet](../evaluation/packets/H1-H2-evaluator-tally.pdf), and sample-code JSON packets are evaluation materials. The [candidate run summary](../evaluation/results/model-candidates-1-summary.json) and reviewed archive contain model outputs. The earlier presentation script’s “no human results” wording refers to structured study results. The informal feedback should be reported as a separate source of human evidence. [Presentation script](../presentation/PRESENTATION_SCRIPT.md)

## 2. Evaluation matrix

| Evaluation dimension | What was evaluated | Evaluation method | Supporting feedback | Result |
| --- | --- | --- | --- | --- |
| AI counterargument quality | Whether replies advanced the exchange and kept track of who made a claim. | Open-ended gameplay observations, a POI screenshot, and the follow-up report. | A player asked the AI to stop repeating itself. Later, a player quoted the AI’s claim about the benefits of loving someone, and the AI treated the quotation as the player’s own position. [December 11 summary](../presentation/source/playtest.py) · [POI screenshot](../presentation/assets/playtest/repetition-poi.png) · [Follow-up](../README.md#follow-up-playtest-feedback) | Qualitative issues with novelty and speaker attribution. The POI crop shows the complaint and the reply. The earlier replies are outside the crop. |
| AI response availability and contextual coherence | Whether a reply arrived and whether the player found the exchange understandable. | Gameplay screenshots and summarized comments. | The custom-motion match shows repeated missing replies. Testers also reported hard-to-follow wording and unclear attribution. [Arena screenshot](../presentation/assets/playtest/custom-motion-fallback.png) · [Playtest summary](../presentation/source/playtest.py) | Availability failure in one documented match and reported clarity issues. The cause of the failed calls is unknown. |
| Perceived scoring fairness and outcome handling | Treatment of a missing opponent reply and of equal final totals in points play. | Inspect the displayed result and compare the follow-up report with the scoring code. | The missing-reply match ended 78–0 in the player’s favor. A later tester reported an AI win on equal scores and expected a draw. [Result screenshot](../presentation/assets/playtest/custom-motion-result.png) · [Follow-up](../README.md#follow-up-playtest-feedback) · [Timed scoring](../src/game.ts#L106) | The current timed rules send equal totals to a tiebreaker that can choose either side. The playtest raises a fairness and expectations issue. It provides no independent rubric or HP-penalty validation. |
| User experience and perceived opponent tone | Ease of understanding motions, pacing, results labels, and interaction style. | Open-ended comments while or after playing. | Waiting felt too long, some motions or wording were unclear, a tester asked what “Argument summaries” meant, and a tester likened the opponent to a netizen in an argument. [Playtest summary](../presentation/source/playtest.py) · [Follow-up](../README.md#follow-up-playtest-feedback) | Friction in pacing and result interpretation. The netizen comparison suggests a recognizable adversarial style. Enjoyment and whether the tone fit the selected mode remain unknown. |

**Unevaluated by participants in the available records** — Fallacy detection accuracy; contradiction detection accuracy; topic relevance classifier accuracy; rubric accuracy and HP deduction fairness; evidence quality and RAG claim/citation correctness; differentiation among opponent modes or difficulties; comparative multilingual performance; standardized entertainment or replay-intention ratings. Malay gameplay is documented, and it does not supply a cross-language comparison.

## 3. Quantitative results

| Available measure | Value | How to interpret it |
| --- | --- | --- |
| December 11 participants | **6** | Count reported in the summary. It is the only established human sample denominator. There are no participant-by-issue numerators. |
| Follow-up feedback | **4 recorded observations** | Count of feedback items in the follow-up message and README. This is a count of comments, not people or matches. |
| Documented custom-motion result | **Player 78, AI 0** | One match, with five criteria worth up to five points each per side per round. The results screenshot visibly shows Rounds 1–4 as **11–0, 18–0, 19–0, and 15–0**, each out of 25 per side. The fifth row is outside the screenshot. These are game scores from one case, not participant ratings or a measure of judge accuracy. |
| Repeated missing-reply case | **Rounds 1–3 visible** | Three labelled missing-reply cards in the screenshot from the same match. This counts visible turns, not affected people or all failed calls. |
| Repetition complaint | **Round 5** | One screenshot records the complaint and immediate reply. The number of earlier repetitions cannot be reconstructed. |

The player evaluation was **qualitative**. No rating means or distributions, positive/negative participant totals, issue frequencies, or participant percentages are defensible. Any future issue percentage should report the numerator as unique respondents who reported that issue and the denominator as unique eligible respondents observed or asked about it, then calculate `100 × numerator ÷ denominator`. [Playtest summary](../presentation/source/playtest.py) · [Arena screenshot](../presentation/assets/playtest/custom-motion-fallback.png) · [Results screenshot](../presentation/assets/playtest/custom-motion-result.png) · [POI screenshot](../presentation/assets/playtest/repetition-poi.png)

## 4. Qualitative results

| Category | Participant feedback or visible observation | Frequency available | Interpretation |
| --- | --- | --- | --- |
| Strengths or opportunities | A tester compared the exchange to an online argument. The POI screenshot shows a player actively using the interruption to challenge repetition. | One follow-up observation and one visible POI incident. | The exchange elicited a reaction and the POI supported an active challenge. Neither observation establishes that players enjoyed the tone. No explicit positive ratings were recovered. |
| Weaknesses | The initial summary reports confusing wording, unclear motion framing, and replies that seemed to repeat earlier arguments. | Mention counts unavailable. | Short, debatable propositions and concrete replies may lower the work needed to engage with the opponent. |
| NLP problems | The AI reportedly treated its own quoted love claim as the player’s point. A Malay player asked it to stop repeating itself. | One reported attribution example. One visible repetition complaint. | The first example concerns ownership of a quoted proposition across turns. The second raises a novelty issue. Neither isolates an analyzer classification error. |
| Gameplay problems | A custom-motion match repeatedly showed no AI reply and ended 78–0. A tester reported that the AI won a tied match. | One documented missing-reply case and one reported tied outcome. | A system failure can turn a competitive round into an unopposed score. An automatic tiebreaker can conflict with the player’s expectation of a draw. |
| UI/UX problems | Testers reported waiting too long and asked what “Argument summaries” meant. | First-round mention counts unavailable. One follow-up item on the label. | Make the option to move on visible and explain that the results section presents selected lines from each side’s speech. |
| Unexpected observations | The Round 5 reply uses a competitive personal retort before returning to the phone-ban argument. The love-motion player quoted a previous AI turn as part of their rebuttal. | One visible retort and one reported quotation case. | Test the opponent on quoted speech and on keeping provocative language focused on the argument. The mode of either example is not established. |
| Suggestions from testers | A No POI action or a continuous 3-, 5-, or 10-minute debate. Treat equal final scores as a draw. | Suggestions were recorded, with no preference counts. | No POI was selected as the pacing change. The draw request defines a concrete rule change. Continuous timing is a separate design option. |

The table and presentation notes paraphrase participant feedback. Confirm permission before putting participant speech or screenshot excerpts on public slides. [December 11 summary and screenshot notes](../presentation/source/playtest.py) · [Round 5 POI](../presentation/assets/playtest/repetition-poi.png) · [Follow-up README](../README.md#follow-up-playtest-feedback) · [Study consent draft](../evaluation/questionnaires/CONSENT_AND_RECRUITMENT.md)

## 5. NLP-specific findings

The technical numbers below are from archived synthetic fixtures or model runs. They are separate from the completed human playtest.

| Component | Human experience and limitations | Separate technical evidence | Evidence basis |
| --- | --- | --- | --- |
| Fallacy detection | No documented participant confirmed or disputed a fallacy verdict. The repetition POI challenges reply behavior. Its screenshot does not show a fallacy decision. | E1 labelled **2 of 2** held-out synthetic cases correctly, **100% = 2/2 × 100**. One had no fallacy and one was a slippery slope. This was rules-level candidate detection with no fallback. In a separate three-case benchmark, the AI judge got **1 of 3** fallacy classifications and **3 of 3** challenge-validity decisions correct. [E1 metrics](../evaluation/results/nlp-fixture-test.json) · [AI judge benchmark](../evaluation/results/debate-modes.json) | Quantitative benchmark evidence only. Real-debate accuracy remains open. |
| Contradiction and consistency detection | No participant-labelled contradiction case was recovered. Attributing the AI’s quote to the player is a discourse error, with no evidence that a contradiction detector produced it. | E2 scored **1 of 2**, **50% = 1/2 × 100**. It labelled a consistent example neutral and got the neutral example correct. The two-item test had no contradictory ground-truth case. [E2 metrics](../evaluation/results/nlp-fixture-test.json) | Quantitative consistency fixture evidence only. Contradiction recall is unavailable. |
| Topic relevance detection | Participants noticed reply repetition and attribution confusion. No feedback identifies an incorrect *classifier label*, and the visible POI reply does return to the classroom phone topic. | E3 scored **0 of 2**, **0% = 0/2 × 100**. Both cases were labelled relevant in the reference and missed by the lexical rule. No off-topic reference case was in that slice. [E3 metrics](../evaluation/results/nlp-fixture-test.json) · [POI screenshot](../presentation/assets/playtest/repetition-poi.png) | Quantitative classifier evidence only. Qualitative comments concern generated dialogue. |
| Counterargument generation | Testers encountered missing replies, reported repetition, and reported a misattributed AI quotation. These observations indicate failures in reply availability, novelty, and speaker grounding in particular exchanges. | E5–E7 produced **30/30** matched pairs from 10 synthetic scenarios in three languages. Mean generation was **3.96 s hybrid** and **3.71 s LLM-only**, with retrieval off in both arms. These counts and times measure output availability and latency on the archived inputs. Human preference and quality comparisons were unavailable. [Candidate summary](../evaluation/results/model-candidates-1-summary.json) · [Initial feedback](../presentation/source/playtest.py) · [Follow-up](../README.md#follow-up-playtest-feedback) | Both, for different measures. Human feedback identifies dialogue failures. The technical run measures generation under fixed inputs. |
| RAG and evidence | The Scholar case shows a configured opponent type and missing replies. No participant judgement of retrieved evidence, citation support, or factual correctness was recovered. | E8 yielded **30/30** complete pairs. Retrieval-on emitted **33 citations** across 30 replies. The reference hit rate was **100% = 30 reference hits / 30 eligible inputs × 100** for Recall@5 with curated reference material already supplied. Mean generation was **4.09 s on** and **3.50 s off**. These figures do not establish veracity or whether citations support their linked claims. [Candidate summary](../evaluation/results/model-candidates-1-summary.json) · [Study run guide](STUDY_RUN.md) | Quantitative retrieval coverage only. Human verification remains open. |

The archived opponent-mode benchmark used the same four English inputs for each mode. It logged **4/4** accepted outputs for Keyboard Warrior, **1/4** for Debater, and **0/4** for Scholar, with **zero human ratings** in every mode. This is a generation and validation check. It cannot identify which mode produced the tester’s netizen-like experience or whether people could distinguish the modes. [Mode benchmark](../evaluation/results/debate-modes.json) · [Technical methodology](../presentation/EVALUATION_METHODOLOGY.md)

## 6. Feedback-driven improvements

The gameplay changes below are in commit `adbe781` (“Update RageBait for the next playtest”). Verification refers to developer tests or observed participant feedback as specified. At report preparation, the current test suite passed **88 tests**. The prior conversation also contains the browser, build, and live-model smoke results. [Commit](https://github.com/Jeminana/RageBait/commit/adbe781) · [Opponent regression tests](../tests/opponent.test.mjs)

| Identified problem | Participant feedback | Implemented improvement | Verification status |
| --- | --- | --- | --- |
| Custom-motion replies missing and counted as zero | One Malay custom-motion match showed missing replies and ended 78–0. | Added reply and scoring retries that preserve the exchange, and stopped substituting missing replies into a scored custom-motion round. Later removed player-written motions from public setup for the next playtest. [Client](../src/opponent-client.ts) · [Timed turn](../src/timed-turn.ts) · [Setup](../src/main.tsx) | **Implemented, developer-verified.** Browser checks simulated reply and judge failures and confirmed retry, then confirmed preset-only setup across engines. A developer smoke check obtained valid live Malay replies and rubric output in a custom motion before its removal. Participant retest evidence was not recovered. |
| Repetition and weak targeting of the latest point | A tester challenged repetition in a POI, and the initial summary describes unclear or repetitive replies. | Added latest-turn focus, explicit attribution/paraphrasing instructions, and checks for repeats or near-copies in rebuttals and POI answers. [Opponent](../src/opponent.ts) · [Duplicate checks](../src/opponent-dialogue.ts) · [POI](../src/permission.ts) | **Implemented, developer-verified.** Regression tests cover rewrites and repeated phrasing. The follow-up quote-ownership issue remains open. No participant-linked result establishes how much repetition changed. |
| Hard-to-follow motions | The initial summary reports unclear wording or unclear agree/disagree framing. | Public play now offers two everyday topics and one local proverb per language. Proverb meanings appear in setup and are also supplied to the model. [Motion data](../src/localized-motions.ts) · [Setup](../src/main.tsx) | **Implemented, developer-verified.** Browser checks covered all three language menus. Live smoke replies were returned for all three proverbs after clarifying the meaning. A Korean example was awkward. Participant retest evidence was not recovered. |
| Waiting for the opponent | Testers suggested skipping the remaining wait or using a continuous timer. | Added **No POI** to advance as soon as the opponent’s reply is visible and **Continue debate** after a POI resolves. [Arena controls](../src/main.tsx#L423) | **Implemented, developer-verified.** Browser checks exercised early advance and continued play. The continuous timer variant remains a proposal. |
| Ownership of quoted claims | The love-motion player quoted the AI, which reportedly credited the point to the player. | Planned speaker-aware quote handling so the AI responds to the player’s critique of the quote. | **Planned.** The current prompt can still attribute a point in the latest turn to its speaker without distinguishing quoted content. [Follow-up](../README.md#follow-up-playtest-feedback) · [Opponent prompt](../src/opponent.ts#L124) |
| Results language and mode tone | The tester asked what “Argument summaries” meant and compared the exchange to fighting with a netizen. | Planned a clearer label and short explanation, plus a review of tone by opponent mode. | **Planned.** The results screen still uses “Argument summaries.” The mode for the tone report is unknown. [Follow-up](../README.md#follow-up-playtest-feedback) · [Results code](../src/main.tsx#L593) |
| Draws on equal totals | The tester expected equal totals to end in a draw after reporting an AI win. | Planned an explicit **Draw** result with both final totals. | **Planned.** Timed equal totals currently call a tiebreaker. [Follow-up](../README.md#follow-up-playtest-feedback) · [Scoring](../src/game.ts#L106) |

## 7. Evaluation limitations

- **Coverage.** Six participants are documented initially. Participant overlap, number of matches, number of completed tasks, and language and mode settings for the full sample are unknown.
- **Subjectivity and consistency.** Open feedback surfaced concrete problems, with no shared rating scale, controlled task order, or standardized scoring rubric for the playtest itself.
- **Comparability.** No controlled human baseline or random assignment was recovered. The human record cannot isolate effects of prompts, retrieval, language, opponent mode, or changes between builds.
- **Selection and potential bias.** Only selected screenshots and summarized comments survive in the accessible records. Recruitment details, prior familiarity with the project, and missing or unreported opinions are unknown. Their influence cannot be estimated.
- **NLP validity.** The playtest supports claims about the experience of generated debate. It supplies no labelled examples or independent ratings that validate the H1–H4 hypotheses. The small synthetic experiments provide separate component evidence.

## 8. Korean presentation-ready content

Suggested delivery is **about 1 minute 40 seconds** total. Treat the lines below as slide copy, with brief explanations in speech.

### 슬라이드 A · 사용자 평가 설계 · 약 30초

- **목적** — 실제 토론에서 AI가 앞선 발언을 이해하고 반론하는지, 결과를 쉽게 이해할 수 있는지 확인
- **대상 및 방법** — 12월 11일 비공식 플레이테스트 6명과 이후 추가 의견. 자유 의견과 플레이 화면 검토
- **관찰 항목** — 응답 누락과 반복, 주장 인용의 정확성, 대기 시간, 결과 이해도
- **판단 기준** — 발언 출처가 명확한지, 반론이 직전 쟁점에 답하는지, 결과가 납득되는지 정성적으로 검토
- 계획했던 H1–H4의 블라인드 비교와 표준 설문은 실시하지 않음

### 슬라이드 B · 사용자 평가 결과 · 약 35초

- **NLP 발견** — 플레이어가 AI의 주장을 인용했는데, AI가 그 주장을 플레이어의 입장으로 잘못 해석한 사례가 보고됨
- 반론이 반복된다는 지적과 일부 문장이 이해하기 어렵다는 의견이 있었음
- 말레이어 사용자 논제 한 경기에서 AI 응답 누락이 반복됐고, 최종 점수는 **78 대 0**이었음
- ‘논증 요약’의 의미가 불명확했고, 동점이면 무승부로 처리해 달라는 의견이 있었음
- **참가자 평점과 항목별 빈도는 미확인. 78 대 0은 개별 경기 점수**

### 슬라이드 C · 피드백 기반 개선 및 한계점 · 약 35초

- **반영** — 일상 논제와 언어별 속담, ‘질의 없음’ 버튼, 직전 쟁점 중심 반론 지시와 반복 표현 검사
- **추가 개선** — 인용된 원래 발언자 구분, 결과 요약 안내, 모드별 말투 조정, 동점 시 무승부
- **한계** — 소규모 정성 평가. 대조 조건과 표준 점수가 없어 오류 탐지나 검색·인용 성능을 사용자 평가만으로 판단하기 어려움

## 9. Visualizations and source verification

| Slide | Recommended visual | Source and limit |
| --- | --- | --- |
| A | A short flow diagram, **플레이 → 자유 의견 → 정성 분석**, with a text callout for **첫 테스트 6명**. | The count belongs to December 11 only. [Playtest summary](../presentation/source/playtest.py) |
| B | A two-message schematic with speaker labels for the quote-attribution case, plus one small captioned **78 대 0** case card. | Label the schematic **피드백 사례 재구성**. Use a paraphrase in the schematic. Use the screenshot itself only if cleared for presentation. [Follow-up](../README.md#follow-up-playtest-feedback) · [Results screenshot](../presentation/assets/playtest/custom-motion-result.png) |
| C | A three-column table, **문제 → 반영한 개선 → 남은 과제**, with two or three rows. | Use implementation status from the source and commit. Keep developer verification distinct from participant retesting. [Commit](https://github.com/Jeminana/RageBait/commit/adbe781) · [Regression tests](../tests/opponent.test.mjs) |

Use qualitative visuals for these three slides. A participant frequency chart or ratings bar chart would require recoverable response counts and valid denominators. If the technical section presents E1–E8 separately, label it **자동 실험** and show the case counts and denominators alongside the metrics. [Fixture metrics](../evaluation/results/nlp-fixture-test.json) · [Candidate summary](../evaluation/results/model-candidates-1-summary.json)

## 10. Missing information and questions for confirmation

1. Was the follow-up feedback from one new person, from someone among the original six, or from multiple people? Is there a deduplicated count of participants and sessions?
2. Where were the original responses collected? Are there consented and redacted notes, a form export, chat excerpts, or server-side records outside this workspace that preserve counts or verbatim comments?
3. Which builds, platforms, languages, opponent modes, and tasks did people actually use? Which participants completed a match? Which mode produced the netizen-like exchange?
4. Are the full transcripts or result screens available for the love quotation, the tied match, and earlier turns leading to the repetition complaint? They would help check the precise attribution, result, and earlier replies.
5. Did any participant retest No POI, simplified motions, or reply changes? Is there separate permission to present tester quotes or screenshots?

Until those records are available, report six for the initial test, follow-up observations separately, and the human results qualitatively. The project owner’s attached request and messages in this conversation establish that the originally planned methodology was replaced in practice. The repository sources above provide the surviving summaries, artifacts, and implementation evidence.
