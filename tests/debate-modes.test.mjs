import assert from "node:assert/strict";
import test from "node:test";
import { debateModeIds } from "../src/debate-modes.ts";
import { continueMatch, createMatch, playMove, rules } from "../src/game.ts";
import { fixtureArguments, fixtures } from "../src/fixtures.ts";
import { createOpponent, readOpponentContext } from "../src/opponent.ts";
import { createModelJudge } from "../src/model-judge.ts";
import { motions } from "../src/motions.ts";
import { localizedMotions } from "../src/localized-motions.ts";
import { setupSources } from "../src/retrieval.ts";

const motion = motions.find(({ id }) => id === "workweek");
const leap = "One exception means we will have to permit every extreme version of the policy.";
const reasoned = "Allowing one case does not mean every extreme version follows.";
const falseClaim = "The UK pilot covered 2 companies.";
const ordinary = "This decision depends on how the organization handles coverage.";
const source = setupSources(motion.id)[0];
const scores = { Logic: 5, Counterargument: 4, Relevance: 4, Consistency: 4, Support: 4 };
const fallacy = { type: "slippery_slope", label: "Slippery slope", quote: leap,
  explanation: "An exception does not imply allowing every extreme variant.", confidence: 0.95 };
const review = (patch) => ({ ratings: scores, reason: "This is the case for the assigned side.", ...patch });
const challenge = (challenger, target, challengeQuote = reasoned) => ({ ...fallacy, challenger, target, challengeQuote, valid: true });
const judgment = (agree, disagree, challenges = []) =>
  ({ reviews: { agree: review(agree), disagree: review(disagree) }, comment: "The judge scored the arguments.", challenges });
const argument = (text) => ({ kind: "argument", text });
const entry = (side, text, round = 1) => ({ ...argument(text), side, round });
const settings = (debateMode, player = "agree") => ({ motion, debateMode, player, feedback: "round", language: "en" });
const wire = (debateMode, overrides = {}) => readOpponentContext({
  debateMode, motion: motion.title, motionId: motion.id, player: "agree", language: "en",
  round: 1, intensity: "heated", transcript: [], ...overrides,
});

test("all modes use the same quality cap while only Scholar automatically deducts fallacy HP", async () => {
  for (const debateMode of debateModeIds) {
    const services = { ...fixtures, opponent: () => argument(ordinary), judge: () => judgment({ fallacy }) };
    const match = await playMove(await createMatch(settings(debateMode), services), argument(leap), services);
    const result = match.results[0];
    assert.equal(result.reviews.agree.ratings.Logic, 3);
    assert.equal(result.damage.agree.fallacy, debateMode === "scholar" ? rules.fallacyPenalty : 0);
  }
});

test("challenges work in both directions and can target prior rounds, with one penalty per turn and type", async () => {
  for (const player of ["agree", "disagree"]) {
    const services = { ...fixtures,
      opponent: ({ round }) => argument(player === "agree" && round === 1 ? leap : ordinary),
      judge: ({ round }) => judgment(undefined, undefined, round >= 2 ? [challenge(round * 2 - 2, 1), challenge(round * 2 - 2, 1)] : []),
    };
    let match = await createMatch(settings("debater", player), services);
    match = await playMove(match, argument(player === "disagree" ? leap : ordinary), services);
    // Both side orientations use the same rule, regardless of who supplies the challenging side.
    for (const round of [2, 3]) {
      services.opponent = () => argument(player === "disagree" ? reasoned : ordinary);
      match = await continueMatch(match, services);
      match = await playMove(match, argument(player === "agree" ? reasoned : ordinary), services);
      assert.equal(match.results.at(-1).damage.disagree.fallacy, round === 2 ? 6 : 0);
    }
  }
});

test("a bare label or a mismatched target earns no fallacy penalty, even if the model marks it valid", async () => {
  const bare = "That's a slippery slope fallacy.";
  const services = {
    ...fixtures, opponent: () => argument(bare),
    judge: () => judgment({ fallacy }, undefined, [challenge(1, 0, bare), { ...challenge(1, 0, bare), quote: ordinary }]),
  };
  const match = await playMove(await createMatch(settings("keyboard_warrior"), services), argument(leap), services);
  assert.equal(match.results[0].damage.agree.fallacy, 0);
  assert.equal(match.results[0].challenges.length, 1);
});

test("verified false evidence costs HP in every mode and only Scholar adds an unsupported-evidence penalty", async () => {
  for (const debateMode of debateModeIds) {
    for (const status of ["contradicted", "unsupported"]) {
      const services = { ...fixtures, opponent: () => argument(ordinary), judge: () => judgment({ evidence: {
        status, quote: falseClaim, explanation: "The source reports another count.", sourceId: source.id, sourceQuote: source.excerpt,
      } }) };
      const match = await playMove(await createMatch(settings(debateMode), services), argument(falseClaim), services);
      assert.equal(match.results[0].reviews.agree.ratings.Support, status === "contradicted" ? 1 : 3);
      assert.equal(match.results[0].damage.agree.evidence, status === "contradicted" ? 6 : debateMode === "scholar" ? 2 : 0);
    }
  }
});

test("opponent receives mode-specific controls and Scholar gets curated material at the opening", async () => {
  for (const debateMode of debateModeIds) {
    const generated = createOpponent({ model: "test", chat: async (messages) => {
      const payload = JSON.parse(messages[1].content);
      if ("draft" in payload) return { supported: true, unsupported: [] };
      assert.equal(payload.debateMode, debateMode);
      assert.equal(payload.intensity, debateMode === "keyboard_warrior" ? "heated" : "respectful");
      assert.equal(payload.profanityAllowed, debateMode === "keyboard_warrior");
      assert.equal(payload.intentionalFallacyAllowed, false);
      assert.equal(payload.knowledge.length, debateMode === "scholar" ? 1 : 0);
      return { kind: "argument", side: "disagree", language: "en", text: ordinary, citations: [] };
    } });
    const result = await generated(wire(debateMode), "hybrid");
    assert.equal(result.move?.kind, "argument");
  }
});

test("Keyboard Warrior can vary its tactics on its third turn when either side opens", async () => {
  for (const player of ["agree", "disagree"]) {
    const generate = createOpponent({ model: "test", chat: async ([, user]) => {
      const payload = JSON.parse(user.content);
      if ("argument" in payload) return { stance: player === "agree" ? "disagree" : "agree" };
      assert.equal(payload.intentionalFallacyAllowed, true);
      return { kind: "argument", side: payload.side, language: "en", text: ordinary, citations: [] };
    } });
    const prior = [entry("agree", "I would run a small trial."), entry("disagree", "I would require a coverage plan."),
      entry("agree", "Staggering days off could help.", 2), entry("disagree", "The plan needs a clear stop condition.", 2)];
    if (player === "agree") prior.push(entry("agree", "End the trial if coverage drops.", 3));
    const result = await generate(wire("keyboard_warrior", { player, round: 3, transcript: prior }), "hybrid");
    assert.equal(result.move?.kind, "argument");
  }
});

test("the model judge rejects contradicted verdicts without a matching curated excerpt and preserves valid challenges", async () => {
  for (const sourceQuote of [source.excerpt, "The 2022 pilot covered forty mystery companies."]) {
    const context = wire("scholar", { transcript: [entry("agree", `${leap} ${falseClaim}`), entry("disagree", reasoned)] });
    const modelJudge = createModelJudge(async ([system]) => system.content.startsWith("Assess logical fallacies")
      ? { fallacies: { agree: fallacy, disagree: null }, challenges: [challenge(1, 0)] }
      : judgment({
        evidence: { status: "contradicted", quote: falseClaim, sourceId: source.id, sourceQuote, explanation: "The pilot covered 61." },
      }), async () => ({ status: "local", sources: [source] }));
    const result = await modelJudge.judge(context);
    assert.equal(result.reviews.agree.evidence?.status, sourceQuote === source.excerpt ? "contradicted" : undefined);
    assert.equal(result.challenges[0].challengeQuote, reasoned);
  }
});

test("Scholar rewrites a cited draft when the source does not contain the cited English claim", async () => {
  let drafts = 0;
  let checks = 0;
  const generate = createOpponent({ model: "test", chat: async ([system, user]) => {
    const payload = JSON.parse(user.content);
    if ("draft" in payload) {
      checks++;
      assert.equal(payload.draft, ordinary);
      return { supported: true, unsupported: [] };
    }
    if (++drafts === 1) return {
      kind: "argument", side: "disagree", language: "en",
      text: "The six-month UK pilot proved that productivity doubled.",
      citations: [{ sentence: 1, sourceId: source.id, quote: "The trial was a six-month pilot among participating employers." }],
    };
    assert.match(system.content, /not directly backed/);
    return { kind: "argument", side: "disagree", language: "en", text: ordinary, citations: [] };
  } });
  const result = await generate(wire("scholar"), "hybrid");
  assert.equal(checks, 1);
  assert.equal(result.move.text, ordinary);
  assert.equal(result.move.citations, undefined);
});

test("a grounded English reply keeps its reasoning and replaces an embellished citation with the exact source sentence", async () => {
  const citedSentence = "The trial was a six-month pilot among participating employers.";
  const generate = createOpponent({ model: "test", chat: async ([, user]) => {
    const payload = JSON.parse(user.content);
    if ("draft" in payload) {
      assert.equal(payload.draft, `${citedSentence} ${ordinary}`);
      return { supported: true, unsupported: [] };
    }
    return {
      kind: "argument", side: "disagree", language: "en",
      text: `The six-month UK pilot proved that productivity doubled. ${ordinary}`,
      citations: [{ sentence: 1, sourceId: source.id, quote: citedSentence }],
    };
  } });
  const result = await generate(wire("scholar"), "hybrid");
  assert.equal(result.move.text, `${citedSentence} ${ordinary}`);
  assert.equal(result.move.citations[0].claim, citedSentence);
});

test("scripted play uses the new Scholar citations and natural-language call-out flow", async () => {
  const match = await createMatch(settings("scholar"), fixtures);
  const played = await playMove(match, argument(fixtureArguments(motion, "agree").fallacy), fixtures);
  assert.equal(played.transcript[1].citations?.[0].source.id, source.id);
  assert.equal(played.results[0].challenges[0].valid, true);
  assert.equal(played.results[0].damage.agree.fallacy, rules.fallacyPenalty);
});

test("Malay Keyboard Warrior uses aku and kau in generated replies and preserves direct quotes", async () => {
  const draft = "Saya masih tak setuju dengan awak sebab cara anda susah untuk dibuat. Awak kata “Saya boleh cuba.”";
  for (const debateMode of ["keyboard_warrior", "debater"]) {
    const generate = createOpponent({ model: "test", chat: async ([system]) => {
      assert.match(system.content, debateMode === "keyboard_warrior" ? /Guna aku dan kau/ : /yourself saya/);
      return { kind: "argument", side: "disagree", language: "ms", text: draft, citations: [] };
    } });
    const result = await generate(wire(debateMode, { language: "ms", transcript: [entry("agree", "Jadual ini bagi pekerja lebih masa rehat.")] }), "hybrid");
    assert.equal(result.move?.text, debateMode === "keyboard_warrior"
      ? "Aku masih tak setuju dengan kau sebab cara kau susah untuk dibuat. Kau kata “Saya boleh cuba.”" : draft);
  }
});

test("Malay Keyboard Warrior rewrites an opening that answers a silent player", async () => {
  let attempts = 0;
  const opening = "Aku nak empat hari kerja sebab sehari cuti lagi bagi orang lebih masa untuk rehat.";
  const generate = createOpponent({ model: "test", chat: async () => ({
    kind: "argument", side: "agree", language: "ms", citations: [],
    text: attempts++ === 0 ? "Kau kata empat hari kerja tak boleh jalan." : opening,
  }) });
  const result = await generate(wire("keyboard_warrior", { language: "ms", player: "disagree" }), "hybrid");
  assert.equal(attempts, 2);
  assert.equal(result.move?.text, opening);
});

test("Malay Keyboard Warrior's scripted fallback gives a spoken rebuttal without quoting the player", async () => {
  const replyTo = "Saya rasa syif boleh digilirkan supaya pelanggan masih dapat dilayan.";
  const localMotion = localizedMotions("ms").find(({ id }) => id === motion.id);
  const context = { settings: { ...settings("keyboard_warrior"), language: "ms", motion: localMotion },
    round: 1, transcript: [entry("agree", replyTo)] };
  const reply = await fixtures.opponent(context);
  assert.match(reply.text, /Nak gilirkan syif tu senang cakap/);
  assert.match(reply.text, /siapa nak ganti dia\?/);
  assert.ok(!reply.text.includes(replyTo));
  const followUp = await fixtures.opponent({ ...context, round: 2,
    transcript: [...context.transcript, entry("disagree", reply.text), entry("agree", replyTo, 2)] });
  assert.notEqual(followUp.text, reply.text);
});
