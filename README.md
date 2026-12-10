# RageBait

Play a timed debate against a scripted fixture or a local Qwen3 opponent. Choose a motion, take either side, and pick Keyboard Warrior, Debater, or Scholar. Agree opens every exchange.

## Run locally

Use Node.js 22.18 or later.

```sh
npm ci
npm run dev
```

Open the URL Vite prints. The default fixture mode runs in the browser without a model or API keys. English, Korean and Malay are available in setup. Players can mix all three in an argument while the opponent replies in the match language. The current match lives in memory and resets when you reload the page.

With Hybrid or LLM-only enabled, select **Write your own motion** to debate a topic you enter. The preset motions have curated sources and scripted arguments.

```sh
npm test
npm run build
```

## Provisional rules

| Setting | Default |
| --- | --- |
| Rubric | Five criteria, up to 5 points each, total out of 25 |
| Match | Five rounds on the original motion |
| Setup | First motion, Agree, Debater, 1 minute per side |

Press **Enter** to send an argument, answer, or Point of Information (POI). Use **Shift+Enter** to add a line. The opponent's speaking slot ends when its timer runs out.

After Round 5, the higher total rubric score wins. On equal totals, the judge uses the last exchange to break the tie. The results show the winner's avatar and each round's argument analysis and summaries.

Use the arena's concession button to end the match early. Agreeing with or conceding a point stays in the transcript as an argument.

To challenge a fallacy, refer to the earlier argument and explain why the conclusion fails to follow. The judge checks the context and reports the target passage, fallacy type, explanation, and confidence. A detected fallacy can lower Logic.

## Try the fixtures

Open **Try a fixture argument** beneath the debate input to insert a sample. You can also write your own argument. The fixture uses preset scores for exact samples, a default rating for other text, and a small set of exact fallacy quotes. The opponent quotes the latest player argument and selects a scripted angle using motion-specific keywords. Results reflect this scripted behavior.

| To see | Play |
| --- | --- |
| A win on points | Choose Debater and use **Strong rebuttal** in all five rounds. |
| A validated call-out | Choose Debater and Agree, then use **Fallacy example**. The fixture responds to the unsupported leap. |
| A cited reply | Choose Scholar and submit an opening argument on a curated motion. |

The H3 study route uses the earlier HP-based format with Final Stand rules.

## Model integration

The engine in `src/game.ts` accepts separate opponent, judge, and tiebreaker functions. It owns turn order and decides when the match is complete. Versioned mode policies live in `src/debate-modes.ts`. The existing hybrid and LLM-only comparisons hold the checkpoint, debate context, and decoding settings constant across both conditions.

## Study preparation

See the [human evaluation plan](docs/HUMAN_EVALUATION.md) for the H1–H4 forms, recruitment drafts, and synthetic pilot commands.

## Structured argument analysis

See the [argument analysis guide](docs/ARGUMENT_ANALYSIS.md) for the standalone analyzer, E1–E4 fixture metrics, and local model fallback configuration.

## Local model opponent

See the [Qwen3 opponent guide](docs/LOCAL_OPPONENT.md) for local setup, hybrid and LLM-only play, and the matched comparison command.

The [demo rehearsal](docs/DEMO_REHEARSAL.md) records the tested build and live match. The [study run guide](docs/STUDY_RUN.md) covers the generated evaluation candidates and participant handoff.

## Bug reports and feedback

Testers can select **Report a bug** from any screen while playing through the Vite dev or preview server. Reports are saved as JSON files in `.ragebait-runtime/bug-reports/` on the computer running the server. Each file contains the tester's description, a report ID, the time, and game settings such as the screen, language, and round. The form sends only those fields.

The adjacent **Feedback** button collects general comments and suggestions in `.ragebait-runtime/feedback/`.
