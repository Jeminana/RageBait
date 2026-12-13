# RageBait

Play a timed debate against a scripted fixture or a local Qwen3 opponent. Choose a motion, take either side, and pick Keyboard Warrior, Debater, or Scholar. Agree opens every exchange.

## Course submission

- [Korean presentation (PDF)](presentation/RageBait_Final_Presentation_KR.pdf)
- [Korean gameplay demo (2-minute MP4)](demo/RageBait_Cats_vs_Dogs_Korean_2min.mp4) records all five rounds and the results screen for the cats-versus-dogs motion in scripted opponent mode.
- [Expanded NLP evaluation](evaluation/topic-relevance/TOPIC_RELEVANCE_EXPERIMENT.md) compares the production rules, lemmatization, and MiniLM. See the [dataset and reproduction instructions](evaluation/topic-relevance/DATASET_DOCUMENTATION.md) and the [fallacy, consistency, and extraction results](evaluation/topic-relevance/EXPANDED_COMPONENT_BASELINES.md).
- [Human evaluation report](FINAL_HUMAN_EVALUATION_REPORT.md) and [aggregate results](FINAL_EVALUATION_RESULTS.csv) document the frozen argument-quality study and gameplay feedback.

The presentation PDF contains the original two-example NLP fixture results. The expanded evaluation report contains the later held-out comparisons.

## Run locally

Use Node.js 22.18 or later.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. The default fixture mode runs in the browser without a model or API keys. English, Korean and Malay are available in setup. Players can mix all three in an argument while the opponent replies in the match language. The current match lives in memory and resets when you reload the page.

Choose from three everyday motions with scripted arguments in each language. The topics are cats versus dogs as pets, loving versus being loved, and a proverb chosen for the game language.

```sh
npm test
npm run build
```

## Provisional rules

| Setting | Default |
| --- | --- |
| Rubric | Five criteria, up to 5 points each, total out of 25 |
| Match | Five rounds on the original motion |
| Setup | Cats versus dogs, Agree, Debater, 1 minute per side |

Press **Enter** to send an argument, answer, or Point of Information (POI). Use **Shift+Enter** to add a line. The opponent's speaking slot ends when its timer runs out.

In Keyboard Warrior and Debater, the higher total rubric score after Round 5 wins. On equal totals, the judge uses the last exchange to break the tie. Scholar ends with a motion conclusion that draws on both sides and offers a question to explore when the local model is available. Fixture play shows key points raised by each side. All modes include round-by-round argument analysis.

Use the arena's concession button to end the match early. Agreeing with or conceding a point stays in the transcript as an argument.

To challenge a fallacy, refer to the earlier argument and explain why the conclusion fails to follow. The judge checks the context and reports the target passage, fallacy type, explanation, and confidence. A detected fallacy can lower Logic.

## Try the fixtures

Open **Try a fixture argument** beneath the debate input to insert a sample. You can also write your own argument. The fixture uses preset scores for exact samples, a default rating for other text, and a small set of exact fallacy quotes. The opponent quotes the latest player argument and selects a scripted angle using motion-specific keywords. Results reflect this scripted behavior.

| To see | Play |
| --- | --- |
| A win on points | Choose Debater and use **Strong rebuttal** in all five rounds. |
| A validated call-out | Choose Debater and Agree, then use **Fallacy example**. The fixture responds to the unsupported leap. |
| A cited reply | Open `?study=h3`, choose Scholar, and submit an opening argument on a curated motion. |

The H3 study route uses its original motions. Keyboard Warrior and Debater use the HP-based format with Final Stand rules. Scholar uses the same discussion conclusion as timed play.

## Model integration

The engine in `src/game.ts` accepts separate opponent, judge, and tiebreaker functions. It owns turn order and decides when the match is complete. Versioned mode policies live in `src/debate-modes.ts`. The existing hybrid and LLM-only comparisons hold the checkpoint, debate context, and decoding settings constant across both conditions.

## Study preparation

See the [human evaluation plan](docs/HUMAN_EVALUATION.md) for the H1–H4 forms, recruitment drafts, and synthetic pilot commands.

The final evaluation is documented in the [human evaluation report](FINAL_HUMAN_EVALUATION_REPORT.md), [NLP experiment report](FINAL_NLP_EXPERIMENT_REPORT.md), and [aggregate results CSV](FINAL_EVALUATION_RESULTS.csv).

## Structured argument analysis

See the [argument analysis guide](docs/ARGUMENT_ANALYSIS.md) for the standalone analyzer, E1–E4 fixture metrics, and local model fallback configuration.

## Local model opponent

See the [Qwen3 opponent guide](docs/LOCAL_OPPONENT.md) for local setup, hybrid and LLM-only play, and the matched comparison command.

The [demo rehearsal](docs/DEMO_REHEARSAL.md) records the tested build and live match. The [study run guide](docs/STUDY_RUN.md) covers the generated evaluation candidates and participant handoff.

## Bug reports and feedback

Testers can select **Report a bug** from any screen while playing through the Vite dev or preview server. Reports are saved as JSON files in `.ragebait-runtime/bug-reports/` on the computer running the server. Each file contains the tester's description, a report ID, the time, and game settings such as the screen, language, and round. The form sends only those fields.

The adjacent **Feedback** button collects general comments and suggestions in `.ragebait-runtime/feedback/`.

## Future improvements

### Follow-up playtest feedback

| Area | What the tester reported | Proposed improvement |
| --- | --- | --- |
| Speaker attribution | The AI said that loving someone can be beneficial. The player quoted that point to respond, and the AI treated the quoted claim as the player's own position. | Track who originally made a claim when it is quoted. Have the AI acknowledge its own point and respond to what the player said about it. |
| Argument summaries | The tester asked what **Argument summaries** meant on the results screen. | Rename it **Key points from this round** and explain that it shows selected lines from each side's arguments. Make the full arguments easy to find. |
| Opponent tone | A tester likened the exchange to an online argument. | Check whether that intensity matches the selected opponent. Keep Keyboard Warrior sharp and focused on the argument, with a calmer tone for Debater and Scholar. |
| Tied scores | The tester reported that the AI won a match with equal scores and expected a draw. | End a timed match with equal total scores as a **Draw** and show both totals. |

### Player-written motions

Bring back player-written motions after testing reply and scoring reliability across a wider range of topics. Provide examples of clear propositions and let players retry the same exchange when the model fails.
