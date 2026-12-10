# Local Qwen3 opponent

The game offers a scripted fixture by default. When `RAGEBAIT_MODEL` is set, the local Vite server also offers hybrid and LLM-only engines. Both can play any debate mode. The hybrid engine passes available claim, reason, evidence, fallacy, consistency, relevance and claim-type analysis into generation. The LLM-only engine uses the transcript and the same mode policy.

## Start the workspace-local runtime

The approved download placed portable Ollama v0.40.19 and the `qwen3:4b` Q4_K_M GGUF in `.ragebait-runtime`. The project launcher uses the llama.cpp server bundled with that archive. It binds to loopback and uses the downloaded GGUF directly. Both downloads were verified by SHA-256. [Portable Windows runtime](https://docs.ollama.com/windows#standalone-cli) · [Qwen3 model details](https://ollama.com/library/qwen3:4b)

In one terminal run:

```powershell
npm run model:serve
```

In another terminal, start the game:

```powershell
$env:RAGEBAIT_MODEL = 'qwen3:4b'
$env:RAGEBAIT_LLAMA_URL = 'http://127.0.0.1:11435'
npm run dev
```

Choose a debate mode, engine, language and compatible intensity in setup. English, Korean and Malay are available throughout the game. Opponent generation, rubric scoring and challenge validation are separate model requests. If a call fails or returns invalid data, the game can use a visibly labeled scripted fallback. The rules engine applies HP from the rubric and the mode's confirmed fallacy and evidence penalties.

To use an existing Ollama service, set `RAGEBAIT_MODEL` and leave `RAGEBAIT_LLAMA_URL` unset. The optional `RAGEBAIT_OLLAMA_URL` defaults to `http://127.0.0.1:11434`. Both providers accept loopback origins.

## Retrieval and citations

Scholar loads curated motion context on every turn and looks up relevant Wikipedia excerpts for evidence-seeking turns. Debater retrieves on factual turns and can also load reference sources on request. Keyboard Warrior retrieves when **Use reference sources** is enabled. Lookup sends a fixed public query for the motion. Guest arguments stay in the local game and model pipeline. Failed or empty lookups keep the curated source in play. The generation validator checks exact citation spans and asks the model to verify the link. Scholar drafts with unsupported factual assertions can be rewritten or rejected. Human review remains the benchmark for substantive claim and citation correctness. [MediaWiki search API](https://www.mediawiki.org/wiki/API:Search)

English replies present cited facts as verbatim source sentences with separate reasoning. Korean and Malay replies present model-checked translations and retain the original source excerpt in the citation.

## Run a matched comparison

Save a context with this shape as `opponent-input.json`.

```json
{
  "motion": "The four-day workweek should be the default.",
  "player": "agree",
  "round": 1,
  "debateMode": "debater",
  "intensity": "casual",
  "language": "en",
  "transcript": [
    {
      "kind": "argument",
      "side": "agree",
      "round": 1,
      "text": "A shorter week could give teams more recovery time because it adds a day off."
    }
  ]
}
```

```sh
npm run --silent opponent:compare -- opponent-input.json
npm run --silent opponent:compare -- opponent-input.json --rag
```

This outputs unblinded research diagnostics. The default compares hybrid and LLM-only. The second command compares hybrid with and without retrieval using the same extraction for both arms. Each run records input, outputs, decoding settings, generation latency, and fallback events. Failed model responses remain missing in the research output. Use the blinded packet workflow to share eligible outputs with raters.

Historical inputs with `difficulty` continue to use their original policies. New gameplay and benchmark inputs use `debateMode`. The explicit retrieval comparison overrides automatic retrieval so its two arms still differ in source access.

## Compare the debate modes

```sh
npm run debate:benchmark
npm run debate:benchmark -- --score evaluation/results/debate-modes.json ratings.json
```

The benchmark repeats four scripted English inputs in every mode using the same Qwen3 checkpoint, Hybrid engine and Casual request. Case order rotates the modes to distribute timing effects. Scholar interprets Casual as Respectful. The script records generation latency, retrieval, missing responses, model-rated quality and generated fallacy and citation counts. It evaluates the shared judge on three labelled exchanges and exports a separate blinded packet for human review.

Use one copy of the blind packet per rater, then concatenate their completed rows into `ratings.json`. Rate persuasiveness, naturalness, aggressiveness and sarcasm from 1 (low) to 5 (high). For each reply, mark whether it contains a fallacy or concedes a point, count factual claims and substantively correct factual claims, and count citations that support their exact linked claims. Set `observedMode` to the closest of `keyboard_warrior`, `debater` or `scholar`. Leave an unassessed field as `null`. Score mode writes a separate result file and uses the saved replies so annotations stay matched to the original run.

The scripted fixture generated all four replies in each mode on the matched inputs. Scholar cited a curated source in two replies. Keyboard Warrior and Debater generated four uncited replies each. The fixture demonstrates the gameplay policies with a small set of rules and preset arguments.

### Local Qwen3 pilot, 8 December 2026

| Mode | Accepted replies | Cited replies | Mean judge score / 25 | Mean attempt latency |
| --- | ---: | ---: | ---: | ---: |
| Keyboard Warrior | 4/4 | 0 | 15.75 | 3.28 s |
| Debater | 1/4 | 0 | 15.00 | 8.33 s |
| Scholar | 0/4 | 0 | Unavailable | 8.58 s |

Evidence checks rejected three Debater attempts and all four Scholar attempts. The benchmark preserves rejected responses as missing. The app uses the labeled fixture fallback in these cases. The judge flagged zero fallacies in the five accepted replies. Across three labelled exchanges, its standalone fallacy classification was correct on one and its challenge verdict was correct on all three. No generated reply conceded the whole match.

Four English inputs on one motion provide a limited sample. The observed acceptance rates show that the current local model struggles to meet the evidence constraints. The pilot leaves behavioral separation across all three model-driven modes unverified. Factual accuracy, substantive citation correctness, point concessions, persuasiveness, naturalness, aggression, sarcasm and personality adherence await independent ratings. The current blind packet has five replies and no Scholar replies. [Raw pilot results](../evaluation/results/debate-modes.json) · [Blind rating packet](../evaluation/results/debate-modes-blind.json)

## Verification

- Live hybrid and LLM-only generated valid replies against the same Qwen3 model. The measured turns were approximately 1.9 seconds for hybrid and 1.3 seconds for LLM-only on that sample.
- `npm run model:smoke` verified a five-round English match through the Vite API and one live exchange in Korean and Malay. The rerun with schema-constrained judge output recorded seven model judgments and no judge fallbacks.
- The portable runtime detected the RTX 4050 Laptop GPU with 6141 MiB total VRAM. One active generation sample showed 4209 MiB board usage. That reading includes other applications and is not an isolated process peak.
