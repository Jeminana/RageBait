import assert from "node:assert/strict";
import test from "node:test";
import { fixtures, fixtureArguments } from "../src/fixtures.ts";
import { continueMatch, createMatch, playMove, rubric, rules } from "../src/game.ts";
import { localizedMotions } from "../src/localized-motions.ts";
import { createModelJudge } from "../src/model-judge.ts";
import { matchServices } from "../src/opponent-client.ts";
import { readOpponentContext } from "../src/opponent.ts";

const reviews = () => ({
  ratings: Object.fromEntries(rubric.map((key) => [key, 3])),
  reason: "A relevant claim with room for stronger support.",
});
const exchange = [
  { kind: "argument", round: 1, side: "agree", text: "The trial included 61 companies, so we should consider a short pilot." },
  { kind: "argument", round: 1, side: "disagree", text: "If we started a pilot tomorrow, every shop would have to close." },
];
const context = readOpponentContext({
  language: "en", intensity: "casual", difficulty: "medium", motion: "A shorter workweek", player: "agree", round: 1, transcript: exchange,
});

test("Scholar synthesis uses the motion and both sides' arguments without a score or verdict", async () => {
  const result = {
    takeaway: "A pilot could test the shorter workweek while measuring the risk of shop closures.",
    nextQuestion: "What staffing plan would keep shops open during a pilot?",
  };
  const judge = createModelJudge(async ([system, request]) => {
    assert.match(system.content, /Do not rank the speakers, choose a winner/);
    assert.deepEqual(JSON.parse(request.content), {
      motion: context.settings.motion.title,
      turns: exchange.map(({ side, round, text }) => ({ side, round, points: [text] })),
    });
    return result;
  });
  assert.deepEqual(await judge.synthesizeMotion(context), result);
  assert.equal(await createModelJudge(async () => ({ winner: "agree" })).synthesizeMotion(context), null);
});

test("model judge validates both ratings and literal fallacy evidence", async () => {
  const valid = { reviews: { agree: reviews(), disagree: { ...reviews(), fallacy: { label: "Slippery slope", quote: exchange[1].text } } }, comment: "Judge comment" };
  const parsed = await createModelJudge(async () => valid).judge(context);
  assert.equal(parsed.source, "qwen3");
  assert.equal(parsed.reviews.disagree.fallacy.quote, exchange[1].text);
  for (const invalid of [0, 6, 3.5, "3"]) {
    const value = structuredClone(valid);
    value.reviews.agree.ratings.Logic = invalid;
    assert.equal(await createModelJudge(async () => value).judge(context), null);
  }
  const wrongSpeaker = structuredClone(valid);
  wrongSpeaker.reviews.disagree.fallacy.quote = exchange[0].text;
  const mismatched = await createModelJudge(async () => wrongSpeaker).judge(context);
  assert.equal(mismatched.reviews.disagree.fallacy, undefined);
  assert.deepEqual(mismatched.reviews.disagree.ratings, valid.reviews.disagree.ratings);
});

test("Malay judging corrects untranslated feedback without changing scores or evidence", async () => {
  const calls = [];
  const judge = createModelJudge(async (messages) => {
    calls.push(messages);
    if (calls.length === 1) return {
      reviews: {
        agree: { ...reviews(), reason: "Hujah ini memberi alasan yang jelas." },
        disagree: { ...reviews(), fallacy: { label: "Slippery slope", quote: exchange[1].text } },
      },
      comment: "Both sides make arguments with limited evidence.",
    };
    return {
      disagreeReason: "Dakwaan ini relevan tetapi memerlukan bukti yang lebih kukuh.",
      disagreeLabel: "Falasi cerun licin",
      comment: "Kedua-dua pihak memberi hujah tetapi bukti untuk mendukung klaim terhad.",
      agreeReason: "Do not change an already localized value.",
    };
  });
  const result = await judge.judge({ ...context, language: "ms" });
  assert.match(calls[0][0].content, /Bahasa Melayu/);
  assert.deepEqual(Object.keys(JSON.parse(calls[1][1].content)), ["disagreeReason", "comment", "disagreeLabel"]);
  assert.equal(result?.comment, "Kedua-dua pihak memberi hujah tetapi bukti untuk menyokong dakwaan terhad.");
  assert.equal(result.reviews.agree.reason, "Hujah ini memberi alasan yang jelas.");
  assert.deepEqual(result.reviews.disagree.ratings, reviews().ratings);
  assert.equal(result.reviews.disagree.fallacy.label, "Falasi cerun licin");
  assert.equal(result.reviews.disagree.fallacy.quote, exchange[1].text);
});

test("Malay tiebreak translates only the explanation and rejects a failed translation", async () => {
  let calls = 0;
  const judge = createModelJudge(async () => ++calls === 1
    ? { winner: "disagree", explanation: "The second argument answers the strongest claim." }
    : { winner: "agree", explanation: "Hujah kedua menjawab dakwaan terkuat pihak lawan." });
  const result = await judge.breakTie({ ...context, language: "ms" });
  assert.equal(result?.winner, "disagree");
  assert.match(result.explanation, /Hujah kedua/);
  const untranslated = createModelJudge(async () => ({ winner: "disagree", explanation: "The second argument answers the strongest claim." }));
  assert.equal(await untranslated.breakTie({ ...context, language: "ms" }), null);
});

test("both sides receive the same fallacy penalty and a round cannot be rescored", async () => {
  let calls = 0;
  const services = {
    ...fixtures, opponent: () => ({ kind: "argument", text: exchange[1].text }),
    judge: async (_, [agree, disagree]) => {
      calls++;
      return { reviews: {
        agree: { ...reviews(), fallacy: { label: "Slippery slope", quote: agree.text } },
        disagree: { ...reviews(), fallacy: { label: "Slippery slope", quote: disagree.text } },
      }, comment: "Both sides incur the same penalty." };
    },
  };
  const setup = { ...context.settings, motion: localizedMotions("en")[0] };
  const initial = await createMatch(setup, services);
  const result = await playMove(initial, exchange[0], services);
  for (const side of ["agree", "disagree"]) {
    assert.equal(result.results[0].damage[side].fallacy, rules.fallacyPenalty);
    assert.equal(result.results[0].damage[side].score, 0);
  }
  assert.equal(await playMove(result, exchange[0], services), result);
  assert.equal(calls, 1);
});

test("judge failure uses the marked fallback, and a rejected action preserves match state for retry", async () => {
  const setup = { ...context.settings, motion: localizedMotions("en")[0] };
  const services = matchServices({ mode: "hybrid", language: "en", intensity: "casual", retrieval: false },
    async () => Response.json({ error: "Offline" }, { status: 503 }));
  const first = await createMatch(setup, services);
  const judged = await playMove(first, exchange[0], services);
  assert.equal(judged.results[0].source, "fixture_fallback");
  assert.equal(judged.transcript[1].source, "fixture_fallback");
  const broken = { ...fixtures, judge: async () => { throw new Error("unreachable"); } };
  await assert.rejects(playMove(first, exchange[0], broken), /unreachable/);
  assert.equal(first.transcript.length, 0);
  assert.deepEqual(first.hp, { agree: 30, disagree: 30 });
  const retry = await playMove(first, exchange[0], fixtures);
  assert.equal(retry.results.length, 1);
  assert.equal(retry.transcript.length, 2);
});

for (const language of ["en", "ko", "ms"]) {
  test(`localized fixture can play a full ${language} match and a whole-debate concession`, async () => {
    const setup = { ...context.settings, motion: localizedMotions(language)[0], language };
    const text = fixtureArguments(setup.motion, "agree", language).rebuttal;
    let match = await createMatch(setup, fixtures);
    for (let round = 1; round <= 5; round++) {
      match = await playMove(match, { kind: "argument", text }, fixtures);
      assert.equal(match.hp.disagree, 30 - round * 4);
      match = await continueMatch(match, fixtures);
    }
    assert.equal(match.outcome.winner, "agree");
    assert.match(match.outcome.explanation, { en: /finished Round 5/, ko: /찬성.*체력/, ms: /Setuju.*mata hayat/ }[language]);
    const fresh = await createMatch(setup, fixtures);
    const concession = { en: "I concede this debate.", ko: "이 토론 전체를 양보합니다.", ms: "Saya mengalah dalam seluruh debat." }[language];
    assert.equal((await playMove(fresh, { kind: "argument", text: concession }, fixtures)).outcome.method, "concession");
  });
}
