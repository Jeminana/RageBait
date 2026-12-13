import assert from "node:assert/strict";
import test from "node:test";
import { rubric } from "../src/game.ts";
import { analyze, consensus, exportLegacyCandidates, spearman } from "../evaluation/argument-quality/analyze.mjs";
import { contextFor, detectorRanking, evaluatePair, loadDataset, signalsFor } from "../evaluation/argument-quality/experiment.mjs";
import { importResponses, legacyH1Records, parseCsv } from "../evaluation/argument-quality/import-responses.mjs";
import { allocation, columns, encodeCsv, plans, renderPacket } from "../evaluation/argument-quality/materials.mjs";

const dataset = await loadDataset();
const { pairs } = dataset;
const sample = pairs[20];
const ratings = (score) => Object.fromEntries(rubric.map((key) => [key, score]));

test("each frozen pair gets three independent reviewers with balanced display order", () => {
  for (const size of plans) {
    const packets = allocation(pairs, size);
    const counts = new Map();
    let agreeFirst = 0;
    for (const assignments of packets.values()) {
      assert.equal(assignments.length, 90 / size);
      assert.equal(new Set(assignments.map(({ pair }) => pair.id)).size, assignments.length);
      for (const { pair, order } of assignments) {
        agreeFirst += Number(order === "AD");
        counts.set(pair.id, (counts.get(pair.id) ?? 0) + 1);
      }
    }
    assert.equal(packets.size, size);
    assert.deepEqual([...counts.values()], Array(30).fill(3));
    assert.equal(agreeFirst, 45);
  }
});

test("packet discloses role and actual chronology but hides methods and intended directions", () => {
  const html = renderPacket("P-03000001", [{ pair: sample, order: "DA" }], pairs[0], "# Instructions");
  assert.match(html, /A · Disagree \(replies\)/);
  assert.match(html, /B · Agree \(speaks first\)/);
  assert.match(html, /Earlier Agree/);
  assert.doesNotMatch(html, /intendedStronger|structuredAnalysis|judge-0\.3/);
});

test("CSV import supports quoted explanations, remaps display order, and rejects duplicates or a wrong roster", () => {
  const [participantId, assignments] = [...allocation(pairs, 3)].find(([, jobs]) => jobs[0].order === "DA");
  const { pair, order } = assignments[0];
  const reason = 'Quoted "context",\nmore detail';
  const assignment = [participantId, pair.id, order, "yes", ...Array(5).fill(4), ...Array(5).fill(2), "A", reason];
  const candidate = { name: "packet.csv", contents: "\uFEFF" + encodeCsv([columns, assignment]) };
  assert.equal(parseCsv(candidate.contents)[1].at(-1), reason);
  const result = importResponses(dataset, 3, [candidate]);
  assert.equal(result.records[0].stronger, "disagree");
  assert.equal(result.records[0].ratings.disagree.logic, 4);
  assert.equal(result.records[0].ratings.agree.logic, 2);
  assert.equal(legacyH1Records(result)[0].itemId, "H1-101");
  assert.throws(() => importResponses(dataset, 3, [candidate, candidate]), /duplicate/);
  assert.throws(() => importResponses(dataset, 6, [candidate]), /roster/);
});

test("both LLM arms hold decoding and schema constant, preserve chronology, and use game caps", async () => {
  const context = contextFor(sample);
  const signals = await signalsFor(context);
  const outputs = [];
  const calls = [];
  for (const [method, order] of [["B", "AD"], ["C", "DA"]]) {
    const result = await evaluatePair(sample, { method, order, signals, chat: async (messages, settings) => {
      const content = JSON.parse(messages[1].content);
      calls.push({ content, settings });
      if (settings.schema.properties.reviews) return { reviews: {
        agree: { ratings: ratings(5), reason: "reason" }, disagree: { ratings: ratings(4), reason: "reason" },
      }, comment: "comment" };
      return { fallacies: { agree: { type: "other", quote: sample.agree, label: "Other", confidence: .9,
        explanation: "Explains the weakness." }, disagree: null }, challenges: [] };
    } });
    assert.equal(result.status, "ok");
    assert.equal(result.raw.agree.Logic, 5);
    assert.equal(result.scored.agree.Logic, 3);
    outputs.push(result);
  }
  assert.deepEqual(calls[0].settings, calls[2].settings);
  assert.deepEqual(calls[1].settings, calls[3].settings);
  assert.deepEqual(calls[0].content.current, calls[2].content.current);
  assert.deepEqual(calls[0].content.turns.map(({ index }) => index), [0, 1, 2, 3]);
  assert.deepEqual(calls[2].content.turns.map(({ index }) => index), [0, 1, 3, 2]);
  assert.equal(calls[0].content.structuredAnalysis, undefined);
  assert.deepEqual(calls[2].content.structuredAnalysis, signals);
  assert.equal(outputs[0].prediction, outputs[1].prediction);
});

test("one failed required judge pass is retried without substituting fixture scores", async () => {
  const signals = await signalsFor(contextFor(sample));
  let calls = 0;
  const result = await evaluatePair(sample, { method: "C", order: "AD", signals, chat: async () => {
    calls++;
    return null;
  } });
  assert.equal(calls, 4);
  assert.equal(result.status, "failed");
  assert.equal(result.attempts.length, 2);
  assert.ok(result.attempts.every(({ failure }) => /validation/.test(failure)));
  assert.equal(result.raw, null);
  assert.equal(result.scored, null);
  assert.equal(result.prediction, null);
});

test("no comparable detector signals produces unavailability instead of a tie", () => {
  const missing = { value: null };
  const unknown = { fallacy: missing, consistency: missing, relevance: missing };
  assert.equal(detectorRanking({ agree: unknown, disagree: unknown }).prediction, null);
  const clean = { ...unknown, fallacy: { value: { label: "none" } } };
  assert.equal(detectorRanking({ agree: clean, disagree: clean }).prediction, "tie");
});

test("analysis distinguishes explicit ties, split votes, incomplete response sets, and no human data", () => {
  const make = (pairId, stronger, i) => ({ pairId, stronger, participantId: `P-0300000${i + 1}`,
    ratings: { agree: Object.fromEntries(rubric.map((key) => [key.toLowerCase(), 3])),
      disagree: Object.fromEntries(rubric.map((key) => [key.toLowerCase(), 3])) } });
  const records = ["tie", "tie", "agree"].map((vote, i) => make(pairs[0].id, vote, i))
    .concat(["agree", "disagree", "tie"].map((vote, i) => make(pairs[1].id, vote, i)))
    .concat(make(pairs[2].id, "agree", 0));
  const human = consensus(records);
  assert.equal(human.pairs.get(pairs[0].id).preference, "tie");
  assert.equal(human.pairs.get(pairs[1].id).preference, "split");
  assert.equal(human.pairs.has(pairs[2].id), false);
  assert.deepEqual(human.interRater, { numerator: 1, denominator: 6, value: 1 / 6 });
  assert.equal(spearman([1, 1, 3], [2, 2, 5]), 1);
  const log = ["B", "C"].map((method) => ({ pairId: pairs[0].id, method, order: "AD", repeat: 0, probe: null,
    raw: { agree: ratings(3), disagree: ratings(3) }, scored: { agree: ratings(3), disagree: ratings(3) },
    attempts: [], elapsedMs: 10, status: "ok", prediction: "tie" }));
  assert.equal(analyze(dataset, log).human.state, "pending");
  const verified = analyze(dataset, log, { records, consentVersion: "aq-consent-1" });
  assert.equal(verified.comparisons.AD.B.agreement.value, 1);
  assert.equal(verified.comparisons.AD.C.postCap.totalMae.value, 0);
  assert.equal(verified.comparisons.AD.pairedAgreementDifference.value, 0);
  assert.equal(verified.legacyH1RubricMetrics.B.matchedPairs, 1);
  assert.equal(exportLegacyCandidates(dataset, log, "B")[0].H1.id, "H1-101");
});
