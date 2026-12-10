# RageBait human evaluation

This plan implements Task 3 of the [master specification](../RageBait_Master_Specification.md#8-codex-implementation-checklist). The materials are ready for a facilitator dry run with synthetic data. Record pilot feedback and confirm the consent details before collecting participant responses.

| Study | Materials | Planned assignment |
| --- | --- | --- |
| H1 · AI judge reliability | [Rubric form](../evaluation/questionnaires/H1.md) | 30 argument pairs. Each pair receives independent ratings from 3–5 judges. Hide AI scores and exclude a judge from their own matches. |
| H2 · Counterargument quality | [Paired response form](../evaluation/questionnaires/H2.md) | 30 matched pairs. Assign about six pairs per person across 15–20 participants. Balance coverage and A/B order within each language as far as assignments allow. |
| H3 · User experience | [Pre/post form](../evaluation/questionnaires/H3.md) | 15–20 participants, one complete match each. Use the same study code on both forms. |
| H4 · Retrieval reliability | [Claim and citation form](../evaluation/questionnaires/H4.md) | 30 knowledge-dependent inputs. Assign matched response pairs to 3–5 evaluators proficient in the relevant language. Keep the response order and condition key private. |

## Recruit testers

- **Players** · Invite classmates, friends, or people in gaming, debate or language groups. Aim for 15–20 volunteers across H2 and H3. Ask which languages they are comfortable reading and debating in. Include people with a mix of debate experience.
- **Evaluators** · Invite 3–5 people comfortable rating reasoning and checking claims against sources. Give them one practice item with the rubric before assigning study items. Match each assignment to a language they can assess confidently.
- **Pilot** · Start with a couple of players and one evaluator to check the instructions and time. If the build is running locally, arrange a session with access to the game before sending invitations. The same volunteers can take more than one role. Assign H1 judges exchanges they did not play.

Use the [player and evaluator invitations](../evaluation/questionnaires/CONSENT_AND_RECRUITMENT.md). For scheduling, ask for availability, preferred study language, and a contact method only if one is needed.

## What to collect

| When | Collect |
| --- | --- |
| Once per participant | Study code, consent decision and version, consent date, assigned activities, and language preference. Store contact details and consent decisions separately from study answers. |
| **H2** · Player compares replies | For each assigned pair, the pair ID, 1–5 ratings for both replies on logic, relevance, counterargument, understanding of context, naturalness and persuasiveness, and an overall preference of A, B or Equal. |
| **H3** · Player plays a match | Before and after, ask the same four questions about comfort expressing opinions, frustration, anger and relaxation. After the match, collect 1–5 ratings for enjoyment, comfort, feeling understood, challenge, scoring fairness, satisfaction, practice value and willingness to play again. Mark special moves unavailable in the current build. Record the match settings, game build and whether the player finished. |
| **H1** · Evaluator scores arguments | For each pair ID, collect 1–5 scores for each side on logic, counterargument, relevance, consistency and support. Keep AI scores hidden while the evaluator rates. |
| **H4** · Evaluator checks claims and sources | For each pair ID, collect the factual claims and verdicts, the source passage or reason for each verdict, whether each citation supports its claim, and a 1–5 relevance rating for each reply. |

Record skipped tasks and partial sessions under the same study code. The game already collects optional bug reports and product feedback. Use the study forms for the structured answers above. If a tester already left open feedback in the game, let them skip the optional written prompts in H3. Keep transcripts only when that tester has expressly agreed to transcript retention.

## Participant journey

| Step | Players | Evaluators |
| --- | --- | --- |
| 1. Invitation | Pick a session time and tell the facilitator your preferred language. | Tell the facilitator which languages you can assess and whether you can score arguments, check claims, or do both. |
| 2. Consent | Read the study information, ask questions, and choose whether to participate. Receive a study code if you join. | Read the same study information with your assigned tasks and time estimate. Receive a study code if you join. |
| 3. First activity | **H3.** Answer the four pre-match questions, choose your setup, and play one full match. Repeat the four questions and rate the experience immediately afterward. | **H1.** Practise the rubric on an example. Rate both sides of the assigned pairs independently before seeing anyone else's scores. |
| 4. Second activity | **H2.** Read each assigned debate context, rate A and B independently, then choose A, B, or Equal. Plan around six pairs if the pilot confirms the timing. | **H4.** Read the assigned answers and reference evidence. Verify factual claims, inspect each citation, and rate relevance. |
| 5. Finish | Submit with your study code. Keep the study contact and withdrawal information. | Submit with your study code. Flag evidence you could not assess and retain the withdrawal information. |

If someone does only one activity, skip the other. Start the player journey with H3 so comparing model replies in H2 does not shape their first impression of the game. The full player session has a 20–30 minute planning estimate. Check it in the pilot and time the evaluator sessions separately.

## Facilitator workflow

1. Review the [consent and recruitment drafts](../evaluation/questionnaires/CONSENT_AND_RECRUITMENT.md). The project owner fills in the study contact, data access, storage, retention and withdrawal details. Keep contact and consent records in private storage separate from ratings.
2. Assign each participant a random study code of the form `P-` followed by eight uppercase hexadecimal characters. Keep the participant-to-code link private while needed for scheduling or withdrawal. Use the same code if they join more than one study.
3. [Generate the synthetic packets](#local-dry-run) and walk through all four forms. For H3 use the running fixture game as a form rehearsal. Record the build identifier, order, elapsed time, any confusing wording, and any skipped or unavailable items. Rehearse consent refusal, a withdrawal request, and a form retry with invented records.
4. Ask pilot readers to score independently, then compare disagreements about the anchors, labels and evidence. Time a general session against the 20–30 minute planning estimate before quoting it as measured. Revise and version the forms after the pilot.
5. Before the study, freeze sample IDs, assignments, form versions, model checkpoint, prompts, settings and outputs. Match evaluators to languages they can rate. Keep the correct condition mapping, AI scores and annotated evidence in the study owner's files. Distribute only the assigned response or argument packet and the corresponding form.

Use the fixture build for a form rehearsal and record unavailable settings as appropriate. The current game supports English, Korean and Malay. The live model mode also supports intensity adjustment. Special moves are unavailable in this build. Exclude fixture rehearsals from evaluation of real model behavior. In H2 hold Qwen3, context, decoding and knowledge access fixed and enable structured claim and reason extraction in one condition. In H4 hold the hybrid pipeline and model settings fixed and switch retrieval access.

## Local dry run

```sh
npm test
node evaluation/analysis_scripts/study-materials.mjs H1 P-00000001
node evaluation/analysis_scripts/study-materials.mjs H2 P-00000001
node evaluation/analysis_scripts/study-materials.mjs H3 P-00000001
node evaluation/analysis_scripts/study-materials.mjs H4 P-00000001
```

The CLI prints participant-safe **synthetic** packets. Each code gets a reproducible A/B order. Keep study draws and coverage in an assignment sheet for the full set. A pilot packet uses a fictional source for H4 so reviewers can rehearse claim verification without external dependencies.

The export helper accepts consented records with the form field names in the questionnaires. Use it with a separate consent ledger and review any free text for identifiers before passing it in. It exports allowlisted research fields only. Use access controls and separate storage for contact details and re-identification keys. Keep actual participant materials and records out of source control.

## Preparation checks

- `npm test` passed 16 tests, including 6 for the study materials. The tests cover missing labels, invalid quotes, duplicate IDs, topic overlap, blinded packets, A/B ordering and the consented export.
- The four CLI commands each produced a synthetic packet. `npm run build` passed.
- The participant pilot and outreach are pending. Confirm the consent details, then time a pilot session and review disagreements on the labels before freezing the forms. Candidate Qwen3 samples and the analysis commands are in the [study run guide](STUDY_RUN.md).
