import assert from "node:assert/strict";
import test from "node:test";
import { readInput } from "../src/analysis/contract.ts";
import { ollamaFallback } from "../src/analysis/ollama.ts";
import { analyzeArgument } from "../src/analysis/pipeline.ts";
import { rulesAnalyzer } from "../src/analysis/rules.ts";
import { scoreNlp } from "../evaluation/analysis_scripts/nlp-metrics.mjs";
import { seed } from "../evaluation/analysis_scripts/study-materials.mjs";

const inputFor = (text, history = [], language = "en") => ({
  language, motion: "Libraries should open on Sundays.",
  turn: { id: "current", side: "agree", text }, history,
});
const turn = (id, text, side = "agree") => ({ id, text, side });
const spanIsExact = (span, source) => assert.equal(source.slice(span.start, span.end), span.text);

test("mining separates claim, reasons and evidence using exact offsets", async () => {
  const text = "  📚 Libraries should open on Sundays because some readers work Saturdays.\nAccording to the survey, 30% work Saturdays. Source: https://example.test/report.";
  const { analysis } = await analyzeArgument(inputFor(text));
  const { claim, reasons, evidence } = analysis.mining.value;
  assert.equal(claim.start, 2);
  assert.equal(claim.text, "📚 Libraries should open on Sundays");
  assert.equal(reasons[0].text, "some readers work Saturdays");
  assert.deepEqual(evidence.map(({ text }) => text), [
    "According to the survey, 30% work Saturdays.", "https://example.test/report",
  ]);
  [claim, ...reasons, ...evidence].forEach((span) => spanIsExact(span, text));
  assert.equal(analysis.claimType.value, "mixed");
  assert.equal(analysis.fallacy.value.label, "none");
});

test("missing evidence and implicit claims remain explicit", async () => {
  const first = await analyzeArgument(inputFor("The library closes on Sundays."));
  assert.deepEqual(first.analysis.mining.value.evidence, []);
  assert.equal(first.analysis.claimType.value, "factual");
  const second = await analyzeArgument(inputFor("Yes."));
  assert.deepEqual(second.analysis.mining.value, { claim: null, reasons: [], evidence: [] });
  assert.equal(second.analysis.claimType.value, "uncertain");
  const hypothetical = await analyzeArgument(inputFor("If the library opened on Sundays, more people could visit."));
  assert.equal(hypothetical.analysis.claimType.value, "hypothetical");
  assert.equal(hypothetical.analysis.mining.value.reasons[0].text, "If the library opened on Sundays");
});

test("the classifier identifies a fallacy candidate and preserves its supporting span", async () => {
  const text = "That seems fair. Either every branch opens on Sundays or nobody gets any access and there are no other options.";
  const { analysis } = await analyzeArgument(inputFor(text));
  assert.equal(analysis.fallacy.value.label, "false_dilemma");
  assert.equal(analysis.fallacy.value.span.start, text.indexOf("Either"));
  spanIsExact(analysis.fallacy.value.span, text);
});

test("consistency uses relevant same-speaker history and keeps both spans", async () => {
  const prior = turn("earlier", "The library should open on Sundays.");
  const unrelated = turn("newer", "Some students live far away.");
  const opposing = turn("opponent", "The library should not open on Sundays.", "disagree");
  const yes = await analyzeArgument(inputFor(prior.text, [prior, unrelated, opposing]));
  assert.equal(yes.analysis.consistency.value.label, "consistent");
  assert.equal(yes.analysis.consistency.value.priorTurnId, prior.id);
  const no = await analyzeArgument(inputFor(opposing.text, [prior, unrelated, opposing]));
  const comparison = no.analysis.consistency.value;
  assert.equal(comparison.label, "contradiction");
  assert.equal(comparison.priorTurnId, prior.id);
  spanIsExact(comparison.priorSpan, prior.text);
  spanIsExact(comparison.currentSpan, opposing.text);
  const neutral = await analyzeArgument(inputFor("The community pool is free.", [prior, opposing]));
  assert.deepEqual(neutral.analysis.consistency.value,
    { label: "neutral", priorTurnId: null, priorSpan: null, currentSpan: null });
  const scoped = await analyzeArgument(inputFor("The library should not open on Sundays during renovations.", [prior]));
  assert.equal(scoped.analysis.consistency.value.label, "uncertain");
  const conditional = await analyzeArgument(inputFor("If there is renovation work, the library should not open on Sundays.", [prior]));
  assert.equal(conditional.analysis.consistency.value.label, "uncertain");
});

test("relevance reports separate motion and opposing-turn comparisons", async () => {
  const opponent = turn("opponent", "Staffing costs matter for a weekend shift.", "disagree");
  const response = await analyzeArgument(inputFor("Staffing costs can be covered by rotating shifts.", [opponent]));
  assert.equal(response.analysis.relevance.value.label, "relevant");
  assert.equal(response.analysis.relevance.value.motionScore, 0);
  assert.equal(response.analysis.relevance.value.opposingTurnId, opponent.id);
  assert.ok(response.analysis.relevance.value.opposingScore > 0);
  const unrelated = await analyzeArgument(inputFor("My favorite breakfast is toast.", [opponent]));
  assert.equal(unrelated.analysis.relevance.value.label, "off_topic");
});

test("malformed primary results and a missing module use one logged model fallback", async () => {
  const input = inputFor("Libraries should open on Sundays.");
  const events = [];
  let requests = 0;
  const result = await analyzeArgument(input, {
    analyzer: { ...rulesAnalyzer, mining: () => ({ claim: { text: "invented", start: 0, end: 8 }, reasons: [], evidence: [] }), claimType: undefined },
    async fallback(received, requested) {
      requests++;
      assert.deepEqual(received, input);
      assert.deepEqual(requested, ["mining", "claimType"]);
      return { mining: rulesAnalyzer.mining(input), claimType: "subjective", fallacy: { label: "invented" } };
    },
    log: (event) => events.push(event),
  });
  assert.equal(requests, 1);
  assert.equal(result.analysis.mining.source, "llm_fallback");
  assert.equal(result.analysis.claimType.value, "subjective");
  assert.equal(result.analysis.fallacy.source, "specialized");
  assert.deepEqual(events, result.fallbackEvents);
  assert.deepEqual(events.map(({ module, reason, outcome, condition }) => [module, reason, outcome, condition]), [
    ["mining", "invalid_output", "used", "structured"], ["claimType", "unavailable", "used", "structured"],
  ]);
});

test("unusable fallback outputs remain unavailable and preserve successful modules", async () => {
  const input = inputFor("Libraries should open on Sundays.");
  const analyzer = { ...rulesAnalyzer, claimType: undefined };
  const invalid = await analyzeArgument(input, { analyzer, fallback: async () => ({ claimType: "made_up" }) });
  assert.deepEqual(invalid.analysis.claimType, { source: "unavailable", value: null });
  assert.equal(invalid.analysis.mining.source, "specialized");
  assert.equal(invalid.fallbackEvents[0].outcome, "invalid_output");
  const failure = await analyzeArgument(input, { analyzer, fallback: async () => { throw new Error("unreachable"); } });
  assert.equal(failure.fallbackEvents[0].outcome, "failed");
  const unconfigured = await analyzeArgument(inputFor("Des bibliothèques devraient ouvrir le dimanche.", [], "fr"));
  assert.equal(unconfigured.fallbackEvents.length, 5);
  assert.ok(unconfigured.fallbackEvents.every(({ outcome }) => outcome === "not_configured"));
});

test("localized mining extracts Malay and Korean clause spans", async () => {
  const ms = "Perpustakaan patut dibuka pada hari Ahad kerana ramai bekerja pada hari Sabtu.";
  const ko = "토요일에 일하는 사람이 많기 때문에 일요일에 도서관을 열어야 합니다.";
  for (const [language, text, claim] of [["ms", ms, "Perpustakaan patut dibuka pada hari Ahad"],
    ["ko", ko, "일요일에 도서관을 열어야 합니다"]]) {
    const result = await analyzeArgument(inputFor(text, [], language));
    assert.equal(result.analysis.mining.source, "specialized");
    assert.equal(result.analysis.mining.value.claim.text, claim);
    assert.equal(result.analysis.mining.value.reasons.length, 1);
    spanIsExact(result.analysis.mining.value.reasons[0], text);
  }
});

test("the local model adapter parses quotes, validates repeated spans and avoids public endpoints", async () => {
  assert.throws(() => ollamaFallback("qwen3", "https://example.test"), /loopback/);
  const text = "The library should open. The library should open.";
  const input = inputFor(text);
  let body;
  const fallback = ollamaFallback("qwen3:test", undefined, async (url, request) => {
    assert.equal(url.href, "http://127.0.0.1:11434/api/chat");
    assert.equal(request.redirect, "error");
    body = JSON.parse(request.body);
    return Response.json({ message: { content: JSON.stringify({
      mining: { claim: "The library should open", reasons: [], evidence: [] }, claimType: "subjective",
    }) } });
  });
  const result = await analyzeArgument(input, {
    analyzer: { ...rulesAnalyzer, mining: undefined, claimType: undefined }, fallback,
  });
  assert.equal(body.model, "qwen3:test");
  assert.equal(body.options.temperature, 0);
  assert.deepEqual(JSON.parse(body.messages[1].content), input);
  assert.equal(result.analysis.mining.source, "unavailable");
  assert.equal(result.analysis.claimType.source, "llm_fallback");
  const unique = inputFor("The library should open. It is quiet.");
  const uniqueResult = await analyzeArgument(unique, { analyzer: { ...rulesAnalyzer, mining: undefined, claimType: undefined }, fallback });
  assert.equal(uniqueResult.analysis.mining.source, "llm_fallback");
  spanIsExact(uniqueResult.analysis.mining.value.claim, unique.turn.text);
});

test("analysis rejects duplicate turn IDs and blank input", () => {
  assert.throws(() => readInput(inputFor("Open on Sundays", [turn("current", "Close Sundays")])), /unique/);
  assert.throws(() => readInput(inputFor("   ")), /Expected language/);
});

test("E1–E4 metrics report labelled fixtures, exact spans and missing predictions", async () => {
  const cases = await Promise.all(seed.annotations.map(async ({ id, topic, labels: gold, text, prior }) => {
    const input = { ...inputFor(text, [turn(id, prior)]), motion: seed.topics.find(({ id }) => id === topic).motions[0] };
    return { text, gold, output: await analyzeArgument(input) };
  }));
  const metrics = scoreNlp(cases);
  assert.equal(metrics.E1.confusion.none.none, 4);
  assert.equal(metrics.E2.byLabel.contradiction.recall, 1);
  assert.equal(metrics.E3.scored, 6);
  assert.equal(metrics.E4.spans.f1, 1);
  assert.equal(metrics.E4.byField.evidence.f1, null);
  cases[0].output.analysis.mining = { source: "unavailable", value: null };
  cases[0].output.analysis.relevance = { source: "unavailable", value: null };
  const missing = scoreNlp(cases);
  assert.equal(missing.E3.missing, 1);
  assert.equal(missing.E4.missing, 1);
  assert.equal(missing.sourceCounts.unavailable, 2);
});
