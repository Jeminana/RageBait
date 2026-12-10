import assert from "node:assert/strict";
import test from "node:test";
import { analyzeHuman } from "../evaluation/analysis_scripts/human-metrics.mjs";
import { blindCandidates, candidateInputs, summarizeCandidates } from "../evaluation/analysis_scripts/model-study.mjs";
import { responseOrder } from "../evaluation/analysis_scripts/study-materials.mjs";
import { rubric } from "../src/game.ts";

const participantId = "P-00000001";
const modelReview = (score) => ({ ratings: Object.fromEntries(rubric.map((key) => [key, score])), reason: "Private model reasoning." });
const ratings = (score) => ({ logic: score, counterargument: score, relevance: score, consistency: score, support: score, context: score, naturalness: score, persuasiveness: score });
const move = { kind: "argument", text: "Measure service hours before and after the schedule changes." };
const run = (condition, retrieval = false) => ({
  move, retrieval, event: { condition, analysis: "specialized", generationMs: 10, sourceIds: retrieval ? ["kb-uk-workweek"] : [] },
});
const input = candidateInputs()[0].h2;
const item = {
  language: "en",
  H1: { id: "H1-001", exchange: [input.transcript[0], move], judge: { reviews: { agree: modelReview(3), disagree: modelReview(3) } } },
  H2: { id: "H2-001", input, runs: [run("hybrid"), run("llm_only")] },
  H4: { id: "H4-001", input, runs: [run("hybrid"), run("hybrid", true)], references: [{ id: "kb-uk-workweek", title: "Pilot", excerpt: "Sample reference." }] },
};
const response = (study, answers, details = {}) => ({
  study, itemId: `${study}-001`, participantId, consented: true, consentVersion: "v1", answers, ...details,
});

test("candidate plan has 30 unique IDs and balanced language coverage", () => {
  const inputs = candidateInputs();
  assert.equal(inputs.length, 30);
  assert.equal(new Set(inputs.map(({ number }) => number)).size, 30);
  for (const language of ["en", "ko", "ms"]) {
    const rows = inputs.filter((row) => row.language === language);
    assert.equal(rows.length, 10);
    assert.equal(new Set(rows.map(({ topic }) => topic)).size, 3);
    assert.ok(rows.every(({ h2, h4 }) => h2.transcript[0].side === "agree" && h4.transcript[0].side === "agree"));
  }
});

test("real study packet export hides scores and labels and reports incomplete comparisons", () => {
  for (const study of ["H1", "H2", "H4"]) {
    const report = { plan: { version: "v1" }, records: [item] };
    const packet = blindCandidates(report, study, participantId, [`${study}-001`]);
    assert.doesNotMatch(JSON.stringify(packet), /Private model reasoning|condition|hybrid|llm_only|inputHash/);
  }
  const incomplete = structuredClone(item);
  incomplete.H2.runs[0].move = null;
  const summary = summarizeCandidates([incomplete]);
  assert.equal(summary.E5_E7.completePairs, 0);
  assert.equal(summary.E5_E7.arms[0].missing, 1);
  assert.equal(summary.E8.referenceHits, 1);
});

test("H1 treats equal totals as a tie, drops incomplete ratings and excludes the author's ratings", () => {
  const third = "P-00000003";
  const artifact = structuredClone(item);
  artifact.H1.authorIds = [third];
  const report = analyzeHuman([
    response("H1", { agree: ratings(3), disagree: ratings(3) }),
    response("H1", { agree: ratings(3), disagree: ratings(3) }, { participantId: "P-00000002" }),
    response("H1", { agree: ratings(5), disagree: ratings(1) }, { participantId: third }),
    response("H1", { agree: { logic: 3 } }, { participantId: "P-00000004" }),
  ], [artifact]);
  assert.equal(report.H1.winnerAgreement, 1);
  assert.equal(report.H1.interRaterWinnerAgreement, 1);
  assert.equal(report.H1.meanAbsoluteError, 0);
  assert.equal(report.H1.spearman, null);
  assert.equal(report.H1.excludedSelfRatings, 1);
  assert.equal(report.H1.incompleteRubrics, 1);
});

test("H2 decodes blinded A/B preferences and separates ties and missing ratings", () => {
  const order = responseOrder({ id: item.H2.id, responses: item.H2.runs }, participantId);
  const index = order.findIndex(({ event }) => event.condition === "hybrid");
  const report = analyzeHuman([
    response("H2", { preference: index === 0 ? "A" : "B", a: ratings(index === 0 ? 5 : 2), b: ratings(index === 1 ? 5 : 2) }),
    response("H2", { preference: "Equal" }, { participantId: "P-00000002" }),
    response("H2", {}, { participantId: "P-00000003" }),
  ], [item]);
  assert.equal(report.H2.hybridNonTiedPreference, 1);
  assert.equal(report.H2.ties, 1);
  assert.equal(report.H2.missingPreferences, 1);
  assert.deepEqual(report.H2.hybridMinusLlmOnly, { count: 1, mean: 3 });
});

test("H3 reports paired change, retains attrition and discards non-consented entries", () => {
  const report = analyzeHuman([
    response("H3", { pre: { anger: 3, relaxation: 2 }, post: { anger: 2, relaxation: 3 }, settings: { language: "ms", finished: true } }),
    response("H3", { pre: { anger: 3 }, settings: { language: "ko", finished: false } }, { participantId: "P-00000002" }),
    response("H3", { pre: { anger: 2 }, post: { anger: 5 } }, { participantId: "P-00000003", consented: false }),
  ], []);
  assert.equal(report.coverage.H3.participants, 2);
  assert.deepEqual(report.H3.changes.anger, { count: 1, mean: -1, missingPairs: 1, increased: 0, decreased: 1, equal: 0 });
  assert.equal(report.H3.finished, 1);
});

test("H4 counts uncertain claims, zero citations and assessed citation support separately", () => {
  const order = responseOrder({ id: item.H4.id, responses: item.H4.runs }, participantId);
  const on = order[0].retrieval ? "A" : "B";
  const off = on === "A" ? "B" : "A";
  const report = analyzeHuman([response("H4", {
    claims: [{ response: on, claimId: "01", verdict: "Supported" }, { response: off, claimId: "01", verdict: "Unclear" }],
    citations: [{ response: on, claimId: "01", citationId: "C1", verdict: "Supports" }],
    relevance: { a: 4, b: 4 },
  })], [item]);
  assert.equal(report.H4.on.citationCorrectness, 1);
  assert.equal(report.H4.off.citationCorrectness, null);
  assert.equal(report.H4.off.factualAccuracy, null);
  assert.equal(report.H4.off.unsupportedClaimRate, 1);
});
