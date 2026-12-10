# RageBait annotation guidelines

Use the motion, speaker stance, and relevant preceding turns from the case. Annotate the supplied text in its original language. Mark the smallest span that supports the label. The seed cases store exact substrings. If a substring repeats, record zero-based start and exclusive end offsets in the frozen text.

| Task | Labels and decision rule |
| --- | --- |
| E1 · Fallacy | `none`, `straw_man`, `slippery_slope`, `false_dilemma`, `ad_hominem`, or `uncertain`. A straw man misrepresents an opposing claim. A slippery slope asserts an unsupported chain to an extreme result. A false dilemma excludes plausible alternatives. An ad hominem substitutes a personal attack for reasoning. Quote the relevant inference or attack. Use `none` for an unsupported claim without a clear fallacious inference. |
| E2 · Contradiction | `consistent`, `contradiction`, `neutral`, or `uncertain`. Compare the two claims by the same speaker. Contradiction requires incompatible claims under the same conditions. A change in scope, a hypothetical exception or a clarification may remove the apparent conflict. Use `neutral` when the claims do not bear on each other. |
| E3 · Relevance | `relevant`, `off_topic`, or `uncertain`. A relevant turn offers a claim, reason, clarification or rebuttal that bears on the motion or the opposing point. Merely sharing a keyword is insufficient. |
| E4 · Argument mining | Mark the central conclusion in `claim`, the premises in `reasons`, and any concrete verification material in `evidence`. A claim can be implicit. Use `null` when no claim has an explicit span and an empty array when no reason or evidence is stated. Label a hypothetical example as a reason when it explains a mechanism. |

Use the five [H1 rubric criteria](../questionnaires/H1.md) for argument quality and the six [H2 criteria](../questionnaires/H2.md) for reply comparison. For [H4](../questionnaires/H4.md), split compound factual claims into independently checkable propositions. Judge factual accuracy and the support provided by each citation independently. Record the source passage or why it is insufficient. Keep an unclear verdict when the available evidence cannot settle the claim.

Have pilot reviewers label the same cases independently. Compare the label and span disagreements, revise the guidance, and retain the initial annotations and adjudication decision separately. Record uncertain and skipped cases. Group paraphrases, translations and variants under the same topic family before assigning a split. A pilot example stays outside training, validation and held-out evaluation.
