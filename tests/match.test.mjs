import assert from "node:assert/strict";
import test from "node:test";
import {
  completeTimedTurn, continueMatch, createMatch, liveComment, playMove, rubric, rules, sides,
} from "../src/game.ts";
import { fixtureArguments, fixtures } from "../src/fixtures.ts";
import { motions } from "../src/motions.ts";
import { summarizeSpeech } from "../src/round-summary.ts";

const base = { motion: motions[0], player: "agree", difficulty: "medium", feedback: "round" };
const play = (match, text, services = fixtures) => playMove(match, { kind: "argument", text }, services);
const sample = (match, name) => fixtureArguments(match.settings.motion, match.settings.player)[name];

test("round summaries keep distinct points from a message chain and skip an empty turn", () => {
  const messages = [
    { text: "Baik. Cuti tambahan beri pekerja masa untuk rehat." },
    { text: "Cuti tambahan beri pekerja masa untuk rehat. Syif boleh digilirkan." },
    { text: "Kedai masih boleh dibuka lima hari." },
  ];
  const text = messages.map(({ text }) => text).join("\n\n");
  const entry = { kind: "argument", side: "agree", round: 1, messages, text };
  assert.deepEqual(summarizeSpeech(entry, "ms"), {
    fullText: text,
    points: ["Cuti tambahan beri pekerja masa untuk rehat.", "Syif boleh digilirkan.", "Kedai masih boleh dibuka lima hari."],
  });
  assert.deepEqual(summarizeSpeech({ ...entry, passed: true }, "ms"), { points: [], fullText: "" });
});

test("timed play scores each side's completed speech together and gives a pass zero points", async () => {
  let judged = 0;
  const services = {
    ...fixtures,
    opponent: () => { throw new Error("The timed arena owns when the opponent speaks."); },
    judge(context, exchange) {
      judged++;
      assert.equal(exchange[0].text, "We can change the schedule.\n\nWe can do it in shifts.");
      assert.equal(exchange[0].messages.length, 2);
      assert.equal(exchange[1].passed, true);
      return fixtures.judge(context, exchange);
    },
  };
  const settings = { ...base, player: "disagree", turnMinutes: 3 };
  const messages = [{ text: "We can change the schedule." }, { text: "We can do it in shifts.", question: "How would it work?" }];
  let match = await createMatch(settings, services);
  assert.equal(match.turn, "agree");
  match = await completeTimedTurn(match, { kind: "argument", text: messages.map(({ text }) => text).join("\n\n"), messages }, services);
  assert.equal(match.turn, "disagree");
  assert.equal(judged, 0);
  match = await completeTimedTurn(match, { kind: "argument", text: "No argument was given.", passed: true }, services);
  assert.equal(match.phase, "review");
  assert.equal(judged, 1);
  assert.equal(match.results[0].scores.disagree, 0);
  assert.ok(match.results[0].scores.agree > 0);
  assert.equal(await completeTimedTurn(match, { kind: "argument", text: "Duplicate" }, services), match);
  match = await continueMatch(match, services);
  assert.equal(match.turn, "agree");
});

for (const tied of [false, true]) {
  test(`timed play reveals the winner after five rounds ${tied ? "using the tiebreaker" : "using total points"}`, async () => {
    let tiebreaks = 0;
    const review = (points) => ({ ratings: Object.fromEntries(rubric.map((criterion) => [criterion, points])), reason: "Scored." });
    const services = {
      ...fixtures,
      judge: ({ round }) => ({
        reviews: round < 5 ? { agree: review(5), disagree: review(4) }
          : { agree: review(1), disagree: review(tied ? 5 : 4) },
        comment: "Round scored.",
      }),
      breakTie(context, exchange) {
        tiebreaks++;
        assert.equal(context.round, 5);
        assert.deepEqual(exchange.map(({ side }) => side), ["agree", "disagree"]);
        return { winner: "disagree", explanation: "Stronger final rebuttal." };
      },
    };
    let match = await createMatch({ ...base, turnMinutes: 1 }, services);
    for (let round = 1; round <= 5; round++) {
      for (const text of ["Opening argument.", "Response."]) {
        match = await completeTimedTurn(match, { kind: "argument", text }, services);
      }
      if (round < 5) {
        assert.equal(match.phase, "review");
        assert.equal(match.next, round + 1);
        assert.equal(match.outcome, undefined);
        match = await continueMatch(match, services);
      }
    }
    assert.equal(match.phase, "finished");
    assert.equal(match.results.length, 5);
    assert.equal(match.outcome.method, "points");
    assert.equal(match.outcome.winner, tied ? "disagree" : "agree");
    assert.equal(tiebreaks, tied ? 1 : 0);
  });
}

for (const turnMinutes of [1, undefined]) {
  test(`Scholar reaches a motion conclusion after five ${turnMinutes ? "timed" : "untimed"} rounds`, async () => {
    const synthesis = {
      takeaway: "The motion depends on maintaining service coverage with a shorter schedule.",
      nextQuestion: "Could a staggered pilot maintain service coverage?",
    };
    const ratings = (score) => Object.fromEntries(rubric.map((criterion) => [criterion, score]));
    const services = {
      opponent: () => ({ kind: "argument", text: "Coverage may fall on Fridays." }),
      judge: () => ({
        reviews: {
          agree: { ratings: ratings(5), reason: "Proposed a staggered schedule." },
          disagree: { ratings: ratings(turnMinutes ? 5 : 1), reason: "Raised a coverage concern." },
        },
        comment: "Coverage is the open question.",
      }),
      breakTie: () => assert.fail("Scholar should never call the tiebreaker."),
      synthesizeMotion: async ({ transcript }) => {
        assert.equal(transcript.length, 10);
        return synthesis;
      },
    };
    let match = await createMatch({ motion: base.motion, player: "agree", feedback: "round", debateMode: "scholar", turnMinutes }, services);
    for (let round = 1; round <= rules.regularRounds; round++) {
      const move = { kind: "argument", text: "Staggered schedules could protect service coverage." };
      if (turnMinutes) {
        match = await completeTimedTurn(match, move, services);
        match = await completeTimedTurn(match, services.opponent(), services);
      } else {
        match = await playMove(match, move, services);
      }
      if (round < rules.regularRounds) {
        assert.equal(match.next, round + 1);
        match = await continueMatch(match, services);
      }
    }
    assert.equal(match.phase, "finished");
    assert.equal(match.results.length, rules.regularRounds);
    assert.equal(match.outcome.method, "synthesis");
    assert.deepEqual(match.outcome.synthesis, synthesis);
    assert.equal(Object.hasOwn(match.outcome, "winner"), false);
  });
}

test("ending Scholar early keeps completed arguments without awarding a win", async () => {
  const config = { motion: base.motion, player: "disagree", feedback: "round", debateMode: "scholar" };
  let match = await createMatch(config, fixtures);
  match = await playMove(match, { kind: "concede" }, fixtures);
  assert.equal(match.phase, "finished");
  assert.deepEqual(match.transcript.map(({ kind }) => kind), ["argument", "concede"]);
  assert.deepEqual(match.outcome, {
    method: "synthesis", synthesis: null, explanation: "You ended the discussion early.",
  });
});

for (const player of sides) {
  test(`Agree opens and Disagree responds across five rounds when the player is ${player}`, async () => {
    const config = { ...base, player };
    let match = await createMatch(config, fixtures);
    assert.equal(match.transcript.length, player === "agree" ? 0 : 1);
    for (let round = 1; round <= 5; round++) {
      assert.equal(match.turn, player);
      assert.equal(match.round, round);
      match = await play(match, sample(match, "standard"));
      assert.equal(match.phase, "review");
      assert.equal(match.settings.motion, config.motion);
      assert.deepEqual(match.transcript.slice(-2).map((entry) => [entry.side, entry.round]),
        [["agree", round], ["disagree", round]]);
      assert.equal(await play(match, "Duplicate submission"), match);
      assert.equal(match.results.length, round);
      match = await continueMatch(match, fixtures);
    }
    assert.equal(match.outcome.method, "hp");
    assert.notEqual(match.outcome.winner, player);
    assert.equal(match.hp[player], 20);
  });
}

test("the score difference and a confirmed fallacy can damage opposite sides", async () => {
  let match = await createMatch({ ...base, difficulty: "warrior" }, fixtures);
  for (let round = 1; round <= 2; round++) {
    match = await play(match, sample(match, "rebuttal"));
    assert.equal(match.results.at(-1).damage.disagree.fallacy, 0);
    match = await continueMatch(match, fixtures);
  }
  match = await play(match, sample(match, "weak"));
  const { damage, reviews } = match.results[2];
  assert.deepEqual(damage.agree, { score: 10, fallacy: 0, before: 30, after: 20 });
  assert.deepEqual(damage.disagree, { score: 0, fallacy: 6, before: 22, after: 16 });
  assert.equal(reviews.disagree.fallacy.label, "Straw man");
  assert.ok(match.transcript.at(-1).text.includes(reviews.disagree.fallacy.quote));
});

test("fallacies need a label and an exact quote from the speaker", async () => {
  const ratings = Object.fromEntries(rubric.map((criterion) => [criterion, 3]));
  const services = {
    ...fixtures,
    judge: () => ({
      comment: "Malformed fallacy fixture",
      reviews: {
        agree: { ratings, reason: "Agree", fallacy: { label: "", quote: "An argument" } },
        disagree: { ratings, reason: "Disagree", fallacy: { label: "Straw man", quote: "Mismatched text" } },
      },
    }),
  };
  const match = await play(await createMatch(base, services), "An argument", services);
  assert.deepEqual(match.hp, { agree: 30, disagree: 30 });
  assert.equal(match.results[0].reviews.agree.fallacy, undefined);
  assert.equal(match.results[0].reviews.disagree.fallacy, undefined);
});

test("both feedback modes retain the same full results, with comments gated during play", async () => {
  const roundMode = await play(await createMatch(base, fixtures), "An argument");
  const matchMode = await play(await createMatch({ ...base, feedback: "match" }, fixtures), "An argument");
  assert.deepEqual(roundMode.results, matchMode.results);
  assert.ok(liveComment(roundMode.results[0], roundMode.settings.feedback));
  assert.equal(liveComment(matchMode.results[0], matchMode.settings.feedback), undefined);
  assert.ok(matchMode.results[0].comment);
});

test("a point concession continues, a whole-match concession ends immediately", async () => {
  let match = await createMatch(base, fixtures);
  match = await play(match, "I concede that point, but the broader issue remains.");
  assert.equal(match.phase, "review");
  match = await continueMatch(match, fixtures);
  match = await play(match, "I concede the whole debate.");
  assert.equal(match.outcome.winner, "disagree");
  assert.equal(match.outcome.method, "concession");
  assert.equal(match.results.length, 1);
  assert.equal(match.transcript.at(-1).kind, "concede");
});

test("Easy can concede after three scripted strong rebuttals", async () => {
  let match = await createMatch({ ...base, difficulty: "easy" }, fixtures);
  for (let round = 1; round <= 3; round++) {
    match = await play(match, sample(match, "rebuttal"));
    match = await continueMatch(match, fixtures);
  }
  assert.equal(match.outcome.winner, "agree");
  assert.equal(match.outcome.method, "concession");
  assert.equal(match.results.length, 2);
});

test("when one side hits zero, one Final Stand can overturn the HP lead", async () => {
  let match = await createMatch({ ...base, player: "disagree" }, fixtures);
  for (let round = 1; round <= 3; round++) {
    match = await play(match, sample(match, "weak"));
    match = await continueMatch(match, fixtures);
  }
  assert.equal(match.round, "final");
  assert.equal(match.transcript.at(-1).side, "agree");
  assert.deepEqual(match.hp, { agree: 30, disagree: 0 });
  match = await play(match, sample(match, "rebuttal"));
  assert.equal(match.outcome.winner, "disagree");
  assert.equal(match.outcome.method, "final");
  assert.deepEqual(match.hp, { agree: 30, disagree: 0 });
  assert.deepEqual(match.transcript.filter(({ round }) => round === "final").map(({ side }) => side), sides);
  assert.equal(await continueMatch(match, fixtures), match);
});

test("simultaneous zero creates one Final Stand and no further HP update", async () => {
  const ratings = Object.fromEntries(rubric.map((criterion) => [criterion, 3]));
  const services = {
    ...fixtures,
    opponent: () => ({ kind: "argument", text: "Scripted quote" }),
    judge: () => {
      const review = { ratings, reason: "Fixture", fallacy: { label: "Straw man", quote: "Scripted quote" } };
      return { comment: "Each side incurs a fixture penalty.", reviews: { agree: review, disagree: review } };
    },
  };
  let match = await createMatch(base, services);
  for (let round = 1; round <= rules.regularRounds; round++) {
    match = await play(match, "Scripted quote", services);
    match = await continueMatch(match, services);
  }
  assert.equal(match.round, "final");
  assert.deepEqual(match.hp, { agree: 0, disagree: 0 });
  match = await play(match, "Scripted quote", services);
  assert.equal(match.phase, "finished");
  assert.equal(match.results.filter(({ round }) => round === "final").length, 1);
  assert.deepEqual(match.results.at(-1).damage.agree, { score: 0, fallacy: 0, before: 0, after: 0 });
  assert.equal(await continueMatch(match, services), match);
});

test("equal nonzero HP after five rounds starts one Final Stand; a tied score calls the rebuttal tiebreaker", async () => {
  let tiebreaks = 0;
  const services = {
    ...fixtures,
    breakTie(context, exchange) {
      tiebreaks++;
      return fixtures.breakTie(context, exchange);
    },
  };
  let match = await createMatch(base, services);
  for (let round = 1; round <= 5; round++) {
    match = await play(match, sample(match, "balanced"), services);
    assert.equal(match.next, round === 5 ? "final" : round + 1);
    match = await continueMatch(match, services);
  }
  match = await play(match, sample(match, "balanced"), services);
  assert.equal(tiebreaks, 1);
  assert.deepEqual(match.results.at(-1).scores, { agree: 18, disagree: 18 });
  assert.equal(match.outcome.winner, "disagree");
  assert.match(match.outcome.explanation, /directly referenced.*strongest scored point/);
  assert.equal(match.phase, "finished");
  assert.equal(await continueMatch(match, services), match);
});
