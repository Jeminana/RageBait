import assert from "node:assert/strict";
import test from "node:test";
import { scoreRetrieval } from "../evaluation/analysis_scripts/retrieval-metrics.mjs";
import { createOpponent, readOpponentContext } from "../src/opponent.ts";
import { linkCitations, retrieveSources, setupSources } from "../src/retrieval.ts";

const motion = "The four-day workweek should be the default.";
const fact = { id: "t1", side: "agree", text: "According to the trial, 61 companies took part. My draft alias is example-private." };
const opinion = { id: "t1", side: "agree", text: "I prefer a shorter workweek." };
const wikiPage = {
  pageid: 17, title: "Four-day workweek", extract: "Some employers have adopted a four-day workweek.",
  fullurl: "https://en.wikipedia.org/wiki/Four-day_workweek", index: 1,
};

test("setup uses local context, and only an evidence-seeking turn triggers external lookup", async () => {
  let calls = 0;
  const request = async (url) => {
    calls++;
    assert.equal(url.hostname, "en.wikipedia.org");
    assert.equal(url.searchParams.get("gsrsearch"), "four-day workweek United Kingdom trial");
    assert.doesNotMatch(url.href, /example-private/);
    return Response.json({ query: { pages: [wikiPage] } });
  };
  assert.deepEqual(setupSources("workweek").map(({ id }) => id), ["kb-uk-workweek"]);
  assert.equal((await retrieveSources("workweek", motion, "en", undefined, { enabled: true, request })).status, "local");
  assert.equal((await retrieveSources("workweek", motion, "en", opinion, { enabled: true, request })).status, "local");
  assert.equal((await retrieveSources("workweek", motion, "en", fact, { enabled: false, request })).status, "off");
  const factual = await retrieveSources("workweek", motion, "en", fact, { enabled: true, request });
  assert.equal(factual.status, "found");
  assert.deepEqual(factual.sources.map(({ id }) => id), ["kb-uk-workweek", "wiki-17"]);
  assert.equal(calls, 1);
});

test("empty and failed or timed-out lookups preserve the local reference", async () => {
  const empty = await retrieveSources("workweek", motion, "en", fact,
    { enabled: true, request: async () => Response.json({}) });
  assert.equal(empty.status, "empty");
  assert.deepEqual(empty.sources, setupSources("workweek"));
  const timedOut = await retrieveSources("workweek", motion, "en", fact, {
    enabled: true, timeoutMs: 1,
    request: async (_, { signal }) => new Promise((_, reject) => {
      const keepAlive = setTimeout(() => reject(new Error("mock timed out")), 100);
      signal.addEventListener("abort", () => { clearTimeout(keepAlive); reject(signal.reason); }, { once: true });
    }),
  });
  assert.equal(timedOut.status, "unavailable");
  assert.deepEqual(timedOut.sources, setupSources("workweek"));
});

test("claim citations require an offered source, an exact argument claim and an exact source excerpt", () => {
  const sources = setupSources("workweek");
  const claim = "The pilot studied 61 companies";
  const quote = "61 companies and about 2,900 workers";
  const citation = { claim, sourceId: sources[0].id, quote };
  const result = linkCitations([
    citation, citation, { ...citation, sourceId: "invented" },
    { ...citation, claim: "unspoken claim" }, { ...citation, quote: "invented excerpt" },
  ], `${claim}.`, sources);
  assert.deepEqual(result, [{ claim, source: sources[0], quote }]);
});

test("matched retrieval arms vary only the supplied knowledge, and unsupported statistics are qualified", async () => {
  const inputs = [];
  const claim = "The pilot studied 61 companies";
  const quote = "61 companies and about 2,900 workers";
  const generate = createOpponent({
    model: "qwen3:fixture", retrieve: async (id, _, __, ___, { enabled }) =>
      ({ status: enabled ? "local" : "off", sources: enabled ? setupSources(id) : [] }),
    chat: async (messages) => {
      inputs.push(JSON.parse(messages[1].content));
      return {
        kind: "argument", side: "disagree", language: "en",
        text: `${claim}. Research shows 80% of shops saw the same result.`,
        citations: [{ sentence: 1, sourceId: "kb-uk-workweek", quote }],
      };
    },
  });
  const base = readOpponentContext({
    motion, player: "agree", difficulty: "medium", round: 1, intensity: "casual", language: "en",
    transcript: [{ ...fact, kind: "argument", round: 1 }],
  });
  const off = await generate({ ...base, retrieval: false }, "hybrid");
  const on = await generate({ ...base, retrieval: true }, "hybrid");
  assert.deepEqual({ ...inputs[1], knowledge: [] }, inputs[0]);
  assert.equal(off.event.retrieval, "off");
  assert.equal(off.move.citations, undefined);
  assert.deepEqual(on.event.sourceIds, ["kb-uk-workweek"]);
  assert.equal(on.move.citations[0].claim, `${claim}.`);
  assert.match(on.move.text, /Unverified claim — Research shows/);
});

test("retrieval metrics use the top five and expose unavailable citation judgments", () => {
  const report = scoreRetrieval([
    { relevantIds: ["a", "b"], retrievedIds: ["a", "x", "y", "z", "w", "b"],
      citations: [{ verdict: "Supports" }, { verdict: "Does not support" }, { verdict: "Unavailable" }] },
    { relevantIds: [], retrievedIds: [], citations: [] },
  ]);
  assert.deepEqual(report, { caseCount: 2, recallAt5: 0.5, recallCases: 1, citationCorrectness: 0.5, supportingLinks: 1, checkedLinks: 2 });
  assert.equal(scoreRetrieval([]).citationCorrectness, null);
});
