import { createReadStream } from "node:fs";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { analyzeArgument } from "../../src/analysis/pipeline.ts";
import { analysisConfig } from "../../src/analysis/rules.ts";
import { createLlamaClient } from "../../src/analysis/ollama-client.ts";
import { completeTimedTurn, createMatch, rubric, sides } from "../../src/game.ts";
import { createModelJudge, judgeSettings } from "../../src/model-judge.ts";
import { setupSources } from "../../src/retrieval.ts";

export const model = "qwen3:4b";
export const checkpoint = "3e4cb14174460404e7a233e531675303b2fbf7749c02f91864fe311ab6344e4f";
export const version = "aq-judge-1";
export const categoryNames = ["logic", "support", "rebuttal", "relevance", "consistency", "fallacy"];
export const sha256 = (value) => createHash("sha256").update(value).digest("hex");
const runtime = (name) => fileURLToPath(new URL(`../../.ragebait-runtime/${name}`, import.meta.url));
const asTurn = (side, text, round) => ({ kind: "argument", side, text, round });
export const winner = ({ agree, disagree }) => agree > disagree ? "agree" : agree < disagree ? "disagree" : "tie";
export const total = (ratings) => rubric.reduce((sum, key) => sum + ratings[key], 0);

export async function loadDataset(practice = false) {
  const data = (await readFile(new URL(practice ? "practice.json" : "pairs.json", import.meta.url), "utf8"))
    .replace(/\r\n/g, "\n");
  const digest = sha256(data);
  if (!practice && digest !== (await readFile(new URL("pairs.sha256", import.meta.url), "utf8")).trim()) {
    throw new Error("Frozen dataset digest does not match pairs.sha256.");
  }
  const dataset = JSON.parse(data);
  const ids = new Set(dataset.pairs.map(({ id }) => id));
  const motions = new Set(dataset.pairs.map(({ motion }) => motion));
  if (dataset.language !== "en" || ids.size !== dataset.pairs.length || motions.size !== ids.size ||
      (!practice && (ids.size !== 30 || categoryNames.some((category) =>
        dataset.pairs.filter((pair) => pair.category === category).length !== 5)))) {
    throw new Error("Unexpected argument-pair dataset composition.");
  }
  return { ...dataset, digest };
}

export async function experimentLocalChat() {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(runtime("qwen3-4b-q4km.gguf"))) hash.update(chunk);
  if (hash.digest("hex") !== checkpoint) throw new Error("The bundled Qwen3 checkpoint checksum did not match.");
  const origin = "http://127.0.0.1:11435";
  const response = await fetch(`${origin}/health`, { signal: AbortSignal.timeout(5000) });
  if (!response.ok || (await response.json()).status !== "ok") throw new Error("Start npm run model:serve and wait until ready.");
  const key = (await readFile(runtime("llama-api-key"), "utf8")).trim();
  return createLlamaClient(model, origin, fetch, key);
}

export function contextFor(pair) {
  const round = pair.history ? 2 : 1;
  const earlier = pair.history ? sides.map((side) => asTurn(side, pair.history[side], 1)) : [];
  const current = sides.map((side) => asTurn(side, pair[side], round));
  return {
    settings: { motion: { id: pair.catalog ?? "argument_quality", title: pair.motion, angles: [], category: "" },
      debateMode: "debater", feedback: "match", language: "en", player: "agree", turnMinutes: 1 },
    language: "en", intensity: "respectful", round, transcript: [...earlier, ...current],
  };
}

export async function signalsFor(context) {
  const sidesWithSignals = await Promise.all(context.transcript.slice(-2).map(async (entry, offset) => {
    const index = context.transcript.length - 2 + offset;
    const toAnalysisTurn = (turn, id) => ({ id: String(id), side: turn.side, text: turn.text });
    const result = await analyzeArgument({ language: "en", motion: context.settings.motion.title,
      turn: toAnalysisTurn(entry, index), history: context.transcript.slice(0, index).map(toAnalysisTurn) });
    return [entry.side, { turnIndex: index, ...result.analysis }];
  }));
  return Object.fromEntries(sidesWithSignals);
}

export function detectorRanking(signals) {
  const faults = {}, coverage = {};
  for (const side of sides) {
    const { fallacy, consistency, relevance } = signals[side];
    const labels = [fallacy, consistency, relevance].map(({ value }) => value?.label ?? "unavailable");
    coverage[side] = labels.map((label) => !["unavailable", "uncertain", "neutral"].includes(label));
    faults[side] = labels.map((label, i) => coverage[side][i]
      ? Number(i === 0 ? label !== "none" : label === (i === 1 ? "contradiction" : "off_topic")) : null);
  }
  // Score only diagnostics with decisions available for both speakers.
  const common = coverage.agree.map((available, i) => available && coverage.disagree[i]);
  const comparable = common.filter(Boolean).length;
  const useCounts = (side) => faults[side].reduce((sum, fault, i) => sum + (common[i] ? fault : 0), 0);
  return { faults, coverage, comparable, prediction: comparable
    ? winner({ agree: -useCounts("agree"), disagree: -useCounts("disagree") }) : null };
}

const sharedInstruction = "The last two indexed turns are the current exchange. The display array may list them in either order; reconstruct actual chronology from the numeric indices and use each speaker's earlier context only. Provided case facts are stipulated for the scenario. Do not require citations for preferences or illustrative hypotheticals. If a structuredAnalysis field is present, treat it as fallible diagnostic hints, verify each against the original text, and ignore unsupported, uncertain or unavailable signals.";

function displayPayload(payload, pair, order, signals) {
  const chronology = payload.current;
  const [first, second] = payload.turns.slice(-2);
  const turns = order === "DA" ? [...payload.turns.slice(0, -2), second, first] : payload.turns;
  return { ...payload, current: chronology, turns, ...(pair.context && { caseRecord: pair.context }),
    ...(signals && { structuredAnalysis: signals }) };
}

async function scoreWithGame(context, judgment) {
  const services = { judge: () => judgment };
  let match = await createMatch(context.settings, services);
  match = { ...match, round: context.round, transcript: context.transcript.slice(0, -2) };
  for (const entry of context.transcript.slice(-2)) match = await completeTimedTurn(match, entry, services);
  return match.results[0];
}

export async function evaluatePair(pair, { method, order, chat, context = contextFor(pair), signals, repeat = 0, probe = null }) {
  const started = performance.now();
  const attempts = [];
  const base = { pairId: pair.id, category: pair.category, method, order, repeat, probe, version,
    model, checkpoint, judgeVersion: judgeSettings.promptVersion, analysisVersion: analysisConfig.version,
    sourceIds: setupSources(context.settings.motion.id).map(({ id }) => id),
    structuredSignals: method === "B" ? null : signals };
  if (method === "A") {
    return { ...base, ...detectorRanking(signals), raw: null, scored: null, attempts,
      elapsedMs: performance.now() - started, status: "ok" };
  }
  for (let attempt = 1; attempt <= 2; attempt++) {
    const calls = [];
    const validation = { attempt, calls, failure: null };
    attempts.push(validation);
    const judge = createModelJudge(async ([system, user], settings) => {
      const payload = JSON.parse(user.content);
      const adapted = displayPayload(payload, pair, order, method === "C" ? signals : null);
      const messages = [{ ...system, content: `${system.content} ${sharedInstruction}` },
        { ...user, content: JSON.stringify(adapted) }];
      const call = { number: calls.length + 1, inputDigest: sha256(JSON.stringify(messages)),
        settings: { temperature: settings.temperature, seed: settings.seed, think: settings.think,
          numCtx: settings.numCtx, numPredict: settings.numPredict, timeoutMs: settings.timeoutMs },
        schemaDigest: sha256(JSON.stringify(settings.schema)), missingJson: false };
      calls.push(call);
      const output = await chat(messages, settings);
      call.missingJson = output == null;
      if (call.number === 1) call.rawRubric = output?.reviews ?? null;
      if (call.number === 2) call.reasoning = output ?? null;
      return output;
    }, async () => ({ sources: [], status: "off" }));
    try {
      const judgment = await judge.judge(context);
      const reasoning = calls[1]?.reasoning;
      if (!judgment || calls.length !== 2 || calls.some(({ missingJson }) => missingJson) ||
          !reasoning?.fallacies || !sides.every((side) => Object.hasOwn(reasoning.fallacies, side)) ||
          !Array.isArray(reasoning.challenges)) {
        throw new Error("A required model pass failed JSON or rubric validation.");
      }
      const game = await scoreWithGame(context, judgment);
      const ratings = (reviews) => Object.fromEntries(sides.map((side) => [side, reviews[side].ratings]));
      return { ...base, attempts, elapsedMs: performance.now() - started, status: "ok",
        raw: ratings(judgment.reviews), scored: ratings(game.reviews), totals: game.scores, prediction: winner(game.scores),
        explanation: Object.fromEntries(sides.map((side) => [side, judgment.reviews[side].reason])),
        comment: judgment.comment, findings: Object.fromEntries(sides.map((side) => [side, {
          fallacy: game.reviews[side].fallacy ?? null, evidence: game.reviews[side].evidence ?? null,
        }])), challenges: game.challenges };
    } catch (error) {
      validation.failure = error.message;
    }
  }
  return { ...base, attempts, elapsedMs: performance.now() - started, status: "failed",
    raw: null, scored: null, prediction: null };
}
