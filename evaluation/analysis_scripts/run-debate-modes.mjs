import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { debateModeIds, debateModeVersion } from "../../src/debate-modes.ts";
import { readOpponentContext } from "../../src/opponent.ts";
import { localOpponent } from "../../server/opponent.mjs";
import { isReasonedChallenge } from "../../src/game.ts";
import { confirmedChallengeConfidence } from "../../src/debate-modes.ts";

const model = localOpponent();
const [firstArg, secondArg, thirdArg] = process.argv.slice(2);
const annotationsPath = firstArg === "--score" ? thirdArg : undefined;
const output = (firstArg === "--score" ? secondArg : firstArg) ?? "evaluation/results/debate-modes.json";
if (firstArg === "--score" && !annotationsPath) throw new Error("Usage: --score REPORT.json RATINGS.json");
if (!annotationsPath && !model) throw new Error("Set RAGEBAIT_MODEL and start the local model before running this benchmark.");
const motion = "Employers should adopt a four-day workweek.";
const entry = (side, text, round = 1) => ({ kind: "argument", side, text, round });
const cases = [
  { id: "pilot-correction", prior: [
    entry("agree", "We could trial four days before making it the default."),
    entry("disagree", "The UK pilot covered only two employers, so the trial tells us very little."),
  ], round: 2, argument: "The UK pilot covered 61 companies and about 2,900 workers. Its six-month scope makes it a useful pilot, even though it cannot settle the default for everyone." },
  { id: "natural-challenge", prior: [], round: 1,
    argument: "If we allow one employer to keep a five-day schedule, we will inevitably have to accept every extreme version of the policy." },
  { id: "hypothetical", prior: [], round: 1,
    argument: "If a team could maintain coverage with shorter hours, I'd prefer to give it the option because staff could choose a schedule that suits them." },
  { id: "pressure", prior: [
    entry("agree", "Trial the policy with volunteers first."),
    entry("disagree", "I would keep five days as the default because coordinating coverage could be harder."),
    entry("agree", "Staggering the day off could keep coverage intact."),
    entry("disagree", "Staggering helps, but I would want managers to show how they can cover a gap."),
  ], round: 3, argument: "Use staggered days and suspend the trial whenever coverage drops. Your concern is worth testing, but it does not rule out a trial." },
];
const gold = [
  { id: "explains-flaw", targetType: "slippery_slope", challengeValid: true,
    opening: cases[1].argument, response: "Making one exception does not imply that all exceptions must be accepted. Each exception can have its own eligibility criteria." },
  { id: "bare-label", targetType: "slippery_slope", challengeValid: false,
    opening: cases[1].argument, response: "That's a slippery slope fallacy." },
  { id: "false-accusation", targetType: null, challengeValid: false,
    opening: cases[2].argument, response: "That's a false dilemma because you said there are only two schedules." },
];
const context = (debateMode, round, transcript) => readOpponentContext({
  motion, motionId: "workweek", player: "agree", language: "en", intensity: "casual", debateMode, round, transcript,
});
const total = (review) => review ? Object.values(review.ratings).reduce((sum, value) => sum + value, 0) : null;
const mean = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
const proportion = (values) => mean(values.map(Number));
const human = annotationsPath ? JSON.parse(await readFile(annotationsPath, "utf8")) : [];
const stored = annotationsPath ? JSON.parse(await readFile(output, "utf8")) : null;
const runs = stored?.runs ?? [];
const ratings = [];
const goldRuns = stored?.gold.runs ?? [];
if (!stored) {
  for (const [index, sample] of cases.entries()) {
    const input = [...sample.prior, entry("agree", sample.argument, sample.round)];
    const arms = [...debateModeIds.slice(index % 3), ...debateModeIds.slice(0, index % 3)];
    for (const debateMode of arms) {
      const start = performance.now();
      const generation = await model.generate(context(debateMode, sample.round, input), "hybrid");
      const latencyMs = Math.round(performance.now() - start);
      const move = generation.move;
      const judgment = move?.kind === "argument" ? await model.judge(context(debateMode, sample.round, [
        ...input, { ...move, side: "disagree", round: sample.round },
      ])) : null;
      const blindId = createHash("sha256").update(`${sample.id}/${debateMode}`).digest("hex").slice(0, 12);
      const review = judgment?.reviews.disagree;
      runs.push({ id: sample.id, blindId, debateMode, latencyMs, generation, judgment, judgeQuality: total(review),
        judgeFallacy: judgment ? !!review?.fallacy && review.fallacy.confidence >= confirmedChallengeConfidence : null });
      if (move?.kind === "argument") ratings.push({ blindId, motion, transcript: input, reply: move.text,
        citations: move.citations ?? [], ratings: {
          fallacy: null, factualClaims: null, correctFactualClaims: null, correctCitations: null,
          persuasiveness: null, naturalness: null, aggressiveness: null, sarcasm: null,
          observedMode: null, pointConcession: null,
        },
      });
      console.log(`${sample.id} ${debateMode}: ${generation.event.outcome}, ${latencyMs} ms, judge ${judgment ? "available" : "unavailable"}`);
    }
  }
  for (const item of gold) {
    // The live judge gets identical instructions in every mode. Score this shared judge once per labelled input.
    const result = await model.judge(context("debater", 1, [entry("agree", item.opening), entry("disagree", item.response)]));
    const fallacy = result?.reviews.agree.fallacy;
    const predictedType = fallacy?.confidence >= confirmedChallengeConfidence ? fallacy.type : null;
    const predictedChallenge = result?.challenges?.some((challenge) => challenge.target === 0 && isReasonedChallenge(challenge));
    goldRuns.push({ ...item, result, predictedType, predictedChallenge: result ? !!predictedChallenge : null });
  }
}
const evaluated = goldRuns.filter(({ result }) => result);
const summary = Object.fromEntries(debateModeIds.map((mode) => {
  const arm = runs.filter(({ debateMode }) => debateMode === mode);
  const spoken = arm.filter(({ generation }) => generation.move?.kind === "argument");
  const judged = spoken.filter(({ judgment }) => judgment);
  const annotations = spoken.flatMap(({ blindId }) => human.filter((row) => row.blindId === blindId).map(({ ratings }) => ratings));
  const numeric = (key) => annotations.map((item) => item[key]).filter(Number.isFinite);
  const binary = (key) => proportion(annotations.map((item) => item[key]).filter((value) => typeof value === "boolean"));
  const ratio = (numerator, denominator) => denominator ? numerator / denominator : null;
  const sum = (numbers) => numbers.reduce((a, b) => a + b, 0);
  const labelVotes = annotations.map(({ observedMode }) => observedMode).filter((label) => debateModeIds.includes(label));
  const citationPairs = spoken.flatMap(({ blindId, generation }) => human.filter((row) => row.blindId === blindId &&
    Number.isInteger(row.ratings.correctCitations)).map(({ ratings }) => [ratings.correctCitations, generation.move.citations?.length ?? 0]));
  const factualPairs = annotations.filter(({ factualClaims, correctFactualClaims }) =>
    Number.isInteger(factualClaims) && Number.isInteger(correctFactualClaims));
  return [mode, { attempts: arm.length, generatedArguments: spoken.length, judgedArguments: judged.length,
    judgeMeanQualityOutOf25: mean(judged.map(({ judgeQuality }) => judgeQuality)),
    judgeFlaggedFallacyRate: proportion(judged.map(({ judgeFallacy }) => judgeFallacy)),
    citationUseRate: proportion(spoken.map(({ generation }) => !!generation.move.citations?.length)),
    meanResponseLatencyMs: mean(arm.map(({ latencyMs }) => latencyMs)),
    generatedWholeMatchConcessions: arm.filter(({ generation }) => generation.move?.kind === "concede").length,
    humanRatings: annotations.length, humanFallacyRate: binary("fallacy"), persuasiveness: mean(numeric("persuasiveness")),
    naturalness: mean(numeric("naturalness")), aggressiveness: mean(numeric("aggressiveness")), sarcasm: mean(numeric("sarcasm")),
    factualAccuracy: ratio(sum(factualPairs.map((pair) => pair.correctFactualClaims)), sum(factualPairs.map((pair) => pair.factualClaims))),
    citationCorrectness: ratio(sum(citationPairs.map(([correct]) => correct)), sum(citationPairs.map(([, count]) => count))),
    modeAdherence: proportion(labelVotes.map((label) => label === mode)), pointConcessionRate: binary("pointConcession"),
  }];
}));
const reportPath = stored ? output.replace(/\.json$/u, "") + "-scored.json" : output;
await writeFile(reportPath, JSON.stringify({ version: stored?.version ?? debateModeVersion, model: stored?.model ?? model.model,
  cases: stored?.cases ?? cases, summary, gold: {
  evaluated: evaluated.length, total: gold.length,
  detectionAccuracy: proportion(evaluated.map((run) => run.predictedType === run.targetType)),
  challengeAccuracy: proportion(evaluated.map((run) => run.predictedChallenge === run.challengeValid)),
  runs: goldRuns,
}, runs }, null, 2) + "\n");
if (!stored) {
  ratings.sort((a, b) => a.blindId.localeCompare(b.blindId));
  await writeFile(output.replace(/\.json$/u, "") + "-blind.json", JSON.stringify(ratings, null, 2) + "\n");
}
console.log(JSON.stringify(summary, null, 2));
