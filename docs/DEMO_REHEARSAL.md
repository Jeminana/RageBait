# Demo rehearsal and verification

Use the [local opponent guide](LOCAL_OPPONENT.md) to start the workspace model and open the game. Run `npm run preview` with the same model environment to serve the built app. The [build manifest](../evaluation/results/demo-build.json) identifies the tested assets, source hashes, rules and checkpoint. The default fixture still runs without the model.

| Check | Evidence |
| --- | --- |
| Engine and app | `npm test` passed 51 tests and `npm run build` passed. Automated coverage includes both turn orders, dominant and tied fixture matches, invalid submissions, retry safety, equal fallacy penalties, and the once-only Final Stand. |
| Local model | The portable runtime loaded Qwen3 4B Q4_K_M on the RTX 4050 Laptop GPU. The checkpoint SHA-256 and decoding settings are in the build manifest. |
| Complete live game | The final production preview completed three regular rounds and Final Stand in Chrome using four Qwen3 opponent turns and six claim-linked citations. A separate live rehearsal reached Round 5. |
| Multilingual game | Chrome exercised setup, feedback, concession and results in English, Korean and Malay. The [model smoke script](../evaluation/analysis_scripts/smoke-match.mjs) also completed an English game and used the live opponent and judge for one Korean and one Malay exchange. |
| Retrieval recovery | Automated checks cover offline, timeout and empty lookup responses. The game preserves the curated reference when the public lookup fails. |
| NLP metrics | The [held-out fixture report](../evaluation/results/nlp-fixture-test.json) records E1–E4 with two labelled cases. Its results check the metric pipeline and expose weak lexical relevance coverage. |

## Observed issues and fixes

- Portable archive extraction emitted Windows timestamp warnings. The archive digest and every extracted file's expected length matched. Loading the bundled CUDA libraries beside the executable enabled GPU detection.
- The stock chat template spent the generation budget on reasoning, leaving the game response empty. The local launcher uses a Qwen3-compatible non-thinking template for game and study calls.
- Early judge calls sometimes produced malformed data. Schema-constrained responses reduced failures, and span validation now drops an unsupported fallacy flag while retaining valid rubric scores.
- Early retrieval candidates offered relevant excerpts without usable claim links. The opponent now returns a sentence index and an exact source quote. Claims and excerpts are validated before the UI displays links.
- Some late rebuttals under pressure drifted from the assigned side. The current prompt repeats the direction after Round 1 and a separate check rejects a reply whose text takes the wrong side or leaves its position unclear. Keyboard Warrior replies use a localized, mildly condescending lead focused on the argument. Naturalness and stance adherence across the study sample are still for human review.

## Human verification pending

The [study run guide](STUDY_RUN.md) contains the model output and rating workflows. Review the sample responses and translations before pilot distribution. No participant ratings have been collected. Special moves remain unavailable, so the move-heavy check involving special moves was outside this rehearsal.
