import assert from "node:assert/strict";
import test from "node:test";
import {
  exportConsentedResponses, pilotPacket, responseOrder, seed, validateSeed,
} from "../evaluation/analysis_scripts/study-materials.mjs";

const participantId = "P-00000001";

test("seed labels, quotes, study pairs and references validate", () => {
  assert.doesNotThrow(() => validateSeed(seed));
  const missing = structuredClone(seed);
  delete missing.annotations[0].labels.consistency;
  assert.throws(() => validateSeed(missing), /invalid annotation label/);
  const quoteMismatch = structuredClone(seed);
  quoteMismatch.annotations[2].labels.fallacyQuote = "Text missing from the argument";
  assert.throws(() => validateSeed(quoteMismatch), /invalid annotation label or span/);
});

test("duplicate IDs and topic overlap fail validation", () => {
  const duplicate = structuredClone(seed);
  duplicate.items.push(duplicate.items[0]);
  assert.throws(() => validateSeed(duplicate), /duplicate study item ID/);
  const overlap = structuredClone(seed);
  overlap.annotations[0].split = "test";
  assert.throws(() => validateSeed(overlap), /Topic split overlap/);
  const duplicateMotion = structuredClone(seed);
  duplicateMotion.topics[1].motions.push("Libraries should OPEN on Sundays!");
  assert.throws(() => validateSeed(duplicateMotion), /multiple topic families/);
  const pilotOverlap = structuredClone(seed);
  pilotOverlap.items[0].topic = "T-LIBRARY";
  assert.throws(() => validateSeed(pilotOverlap), /Invalid pilot item or topic/);
});

test("synthetic facilitator dry run produces blinded H1–H4 packets", () => {
  const data = structuredClone(seed);
  data.items[0].aiScores = { agree: 17, disagree: 20 };
  for (const study of ["H1", "H2", "H3", "H4"]) {
    const packet = pilotPacket(study, participantId, data);
    assert.equal(packet.synthetic, true);
    assert.equal(packet.items.length, 1);
    assert.match(packet.items[0].itemId, new RegExp(`^${study}-`));
    assert.doesNotMatch(JSON.stringify(packet), /aiScores|condition|llm_only|structured|rag_on|rag_off/);
  }
  const h4 = pilotPacket("H4", participantId, data).items[0];
  assert.equal(h4.references.length, 1);
  assert.deepEqual(h4.responses.map(({ label }) => label), ["A", "B"]);
  assert.equal(h4.responses.flatMap(({ citations }) => citations).length, 1);
});

test("H2 A/B assignment is repeatable and varies across study codes", () => {
  const item = seed.items.find(({ id }) => id === "H2-001");
  const assigned = new Set();
  for (let index = 0; index < 30; index++) {
    const code = `P-${index.toString(16).toUpperCase().padStart(8, "0")}`;
    const [first] = responseOrder(item, code);
    assert.equal(pilotPacket("H2", code).items[0].responses[0].text, first.text);
    assigned.add(first.condition);
  }
  assert.equal(assigned.size, 2);
});

test("analysis export excludes unconsented records and recruitment identifiers", () => {
  const record = {
    participantId, study: "H3", itemId: "H3-001", consented: true, consentVersion: "pilot-1",
    email: "recruit@example.test", name: "Recruit Name", transcript: "Private transcript",
    answers: {
      pre: { comfort: 3, name: "Recruit Name" },
      experience: { specialMoves: null, entertaining: 4 },
      suggestions: "Contact me at recruit@example.test",
      settings: { build: "fixture-0.1", motionId: "workweek", language: "en", difficulty: "medium", finished: true },
    },
  };
  const output = exportConsentedResponses([{ ...record, consented: false }, record]);
  assert.equal(output.length, 1);
  assert.equal(output[0].answers.pre.comfort, 3);
  assert.equal(output[0].answers.post.comfort, null);
  assert.equal(output[0].answers.experience.specialMoves, null);
  assert.equal(output[0].answers.suggestions, null);
  assert.doesNotMatch(JSON.stringify(output), /email|Recruit Name|example\.test|transcript|consented/);
  assert.throws(() => exportConsentedResponses([record, record]), /Duplicate consented response/);
});

test("facilitator can export synthetic H1, H2 and H4 responses", () => {
  const shared = { participantId, consented: true, consentVersion: "pilot-1", freeTextReviewed: true };
  const [h1, h2, h4] = exportConsentedResponses([
    { ...shared, study: "H1", itemId: "H1-001", answers: { agree: { logic: 4 }, disagree: { logic: 3 }, notes: "Both reasons are relevant." } },
    { ...shared, study: "H2", itemId: "H2-001", answers: { a: { logic: 4 }, b: { logic: 4 }, preference: "Equal" } },
    { ...shared, study: "H4", itemId: "H4-001", answers: {
      claims: [{ response: "A", claimId: "01", claim: "Saturday closing is currently 5 p.m.", verdict: "Supported", reviewerName: "private" }],
      citations: [{ response: "A", claimId: "01", citationId: "C01", verdict: "Supports" }],
      relevance: { a: 5, b: 4 },
    } },
  ]);
  assert.equal(h1.answers.agree.logic, 4);
  assert.equal(h1.answers.notes, "Both reasons are relevant.");
  assert.equal(h2.answers.preference, "Equal");
  assert.equal(h4.answers.claims[0].verdict, "Supported");
  assert.equal(h4.answers.citations[0].citationId, "C01");
  assert.doesNotMatch(JSON.stringify(h4), /reviewerName|private/);
});
