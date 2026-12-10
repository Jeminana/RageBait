import assert from "node:assert/strict";
import test from "node:test";
import { localOpponent } from "../server/opponent.mjs";
import { createMatch, continueMatch, playMove } from "../src/game.ts";
import { motions } from "../src/motions.ts";
import { localizedMotions } from "../src/localized-motions.ts";
import { matchServices } from "../src/opponent-client.ts";
import { createOpponent, readOpponentContext } from "../src/opponent.ts";
import { opponentSentences, repeatsOpponentSentence } from "../src/opponent-dialogue.ts";
import { followsReplyLanguage, turnLanguage } from "../src/turn-language.ts";

const motion = motions[0].title;
const playerArg = "A shorter week can protect productivity because the team can cut meetings.";
const mixedTurn = "Saya rasa syif boleh diatur, but customers still need help. 금요일에도 가게는 열어야 해요.";
const entry = (side, text, round = 1) => ({ side, text, round, kind: "argument" });
const settings = { motion: motions[0], player: "agree", difficulty: "medium", feedback: "round" };
const input = (extra = {}) => readOpponentContext({
  motion, player: "agree", round: 1, difficulty: "medium", intensity: "casual", language: "en",
  transcript: [entry("agree", playerArg)], ...extra,
});
const reply = (extra = {}) => ({
  kind: "argument", side: "disagree", language: "en", text: "Cutting meetings helps office teams, but it does not cover customer-facing shifts.", ...extra,
});

test("hybrid and LLM-only prompts differ only by the extracted claim and reasons", async () => {
  const calls = [];
  const client = localOpponent({ RAGEBAIT_OLLAMA_MODEL: "qwen3:4b" }, async (_, request) => {
    calls.push(JSON.parse(request.body));
    return Response.json({ message: { content: JSON.stringify(reply()) } });
  });
  const hybrid = await client.generate(input(), "hybrid");
  const baseline = await client.generate(input(), "llm_only");
  const payload = JSON.parse(calls[0].messages[1].content);
  const { structured, ...common } = payload;
  assert.equal(structured.claim.text, "A shorter week can protect productivity");
  assert.equal(structured.reasons[0].text, "the team can cut meetings");
  assert.deepEqual(JSON.parse(calls[1].messages[1].content), common);
  assert.deepEqual({ ...calls[0], messages: [calls[0].messages[0]] }, { ...calls[1], messages: [calls[1].messages[0]] });
  assert.equal(hybrid.move.source, "qwen3");
  assert.equal(hybrid.event.analysis, "specialized");
  assert.equal(baseline.event.analysis, "not_requested");
  assert.equal(baseline.event.condition, "llm_only");
  assert.deepEqual(baseline.event.fallbackEvents, []);
  assert.ok(hybrid.event.generationMs >= 0);
});

test("model turns validate stance, language, and content", async () => {
  for (const raw of [reply({ side: "agree" }), reply({ language: "ko" }), reply({ text: "" }), { kind: "other" }]) {
    const result = await createOpponent({ chat: async () => raw, model: "fixture" })(input(), "hybrid");
    assert.equal(result.move, null);
    assert.equal(result.event.outcome, "invalid_output");
  }
  const result = await createOpponent({ chat: async () => { throw new Error("unavailable"); }, model: "fixture" })(input(), "llm_only");
  assert.equal(result.event.outcome, "model_unavailable");
});

test("a late response with conflicting stance text uses the normal fallback path", async () => {
  const generate = createOpponent({ model: "fixture", chat: async (messages) =>
    messages[0].content.startsWith("Classify") ? { stance: "agree" } : reply() });
  const result = await generate(input({ round: 3 }), "hybrid");
  assert.equal(result.move, null);
  assert.equal(result.event.outcome, "stance_mismatch");
});

test("model rephrases a repeated sentence while keeping the previous point", async () => {
  const previous = "Kedai kecil susah nak jaga syif.";
  const rephrased = "Saya dah sebut pasal syif tadi. Kalau staf dah cukup-cukup, siapa nak ganti orang yang cuti?";
  let drafts = 0;
  const generate = createOpponent({ model: "fixture", chat: async (messages) => {
    if (messages[0].content.startsWith("Classify")) return { stance: "disagree" };
    drafts++;
    return reply({ language: "ms", text: drafts === 1
      ? "KEDAI KECIL SUSAH NAK JAGA SYIF!" : rephrased });
  } });
  const result = await generate(input({ language: "ms", round: 2, transcript: [
    entry("agree", playerArg), entry("disagree", previous), entry("agree", playerArg, 2),
  ] }), "hybrid");
  assert.equal(drafts, 2);
  assert.equal(result.move?.text, rephrased);
});

test("a second identical model draft is rejected", async () => {
  const previous = reply();
  const generate = createOpponent({ model: "fixture", chat: async () => previous });
  const result = await generate(input({ round: 2, transcript: [
    entry("agree", playerArg), entry("disagree", previous.text), entry("agree", playerArg, 2),
  ] }), "llm_only");
  assert.equal(result.move, null);
  assert.equal(result.event.outcome, "repeated_reply");
});

test("the scripted opponent avoids repeating itself across rounds on the same point", async () => {
  const services = matchServices({ mode: "fixture", language: "en", intensity: "casual", retrieval: false });
  let match = await createMatch(settings, services);
  const earlier = [];
  for (let round = 1; round <= 5; round++) {
    match = await playMove(match, { kind: "argument", text: "The same staff can cover the same shifts." }, services);
    const move = match.transcript.at(-1);
    assert.equal(move?.side, "disagree");
    assert.ok(move.text.trim());
    assert.equal(repeatsOpponentSentence(move.text, opponentSentences(earlier)), false);
    earlier.push(move.text);
    match = await continueMatch(match, services);
  }
  assert.match(earlier[1], /I brought this up before/);
});

test("language, difficulty, and intensity reach the model with the current reply target", async () => {
  for (const [difficulty, intensity, language, name, text] of [
    ["easy", "respectful", "en", "English", "Your point about meetings is fair. Shift coverage remains an issue."],
    ["medium", "casual", "ms", "Malay", "Mesyuarat boleh dikurangkan, tetapi syif pelanggan masih perlu diisi."],
    ["warrior", "heated", "ko", "Korean", "회의를 줄이는 건 좋지만 고객 대응 시간을 해결하지는 못하죠."],
  ]) {
    const generate = createOpponent({
      model: "fixture",
      chat: async (messages) => {
        const payload = JSON.parse(messages[1].content);
        assert.equal(payload.responseLanguage, name);
        assert.equal(payload.difficulty, difficulty);
        assert.equal(payload.intensity, intensity);
        assert.equal(payload.history.find(({ id }) => id === payload.focusTurnId).text, playerArg);
        assert.equal(payload.side, "disagree");
        assert.match(payload.history.at(-1).text, /meetings/);
        if (difficulty === "warrior") assert.match(payload.instructions, /Start with credible reasoning/);
        return reply({ language, text });
      },
    });
    const result = await generate(input({ difficulty, intensity, language }), "llm_only");
    if (difficulty === "warrior") assert.match(result.move.text, /그 주장에는 이 부분이 빠졌군요/);
    assert.ok(result.move.text.endsWith(text));
  }
});

test("Malay opponent uses spoken registers for both model modes and the scripted fallback", async () => {
  const prompts = [];
  const generate = createOpponent({ model: "fixture", chat: async (messages) => {
    prompts.push(messages[0].content);
    return reply({ language: "ms", text: "Saya faham apa awak maksudkan, tapi saya rasa syif masih kena dijaga." });
  } });
  for (const condition of ["hybrid", "llm_only"]) {
    const result = await generate(input({ language: "ms", intensity: "casual" }), condition);
    assert.equal(result.move?.kind, "argument");
  }
  assert.equal(prompts[0], prompts[1]);
  assert.match(prompts[0], /bahasa pasar.*saya.*awak/);
  await generate(input({ language: "ms", intensity: "respectful" }), "hybrid");
  assert.match(prompts[2], /saya.*anda/);
  await generate(input({ language: "ms", player: "disagree", transcript: [] }), "hybrid");
  assert.match(prompts[3], /You support the motion.*speaking first/);

  const services = matchServices({ mode: "hybrid", language: "ms", intensity: "casual", retrieval: false },
    async () => Response.json({ move: null }));
  const match = await createMatch({ ...settings, language: "ms" }, services);
  const replied = await playMove(match, { kind: "argument", text: "Bagi saya, boleh susun syif." }, services);
  assert.match(replied.transcript.at(-1).text, /Saya faham.*awak.*Tapi saya rasa/);
});

test("only the spoken sentences reach the transcript when the model continues writing", async () => {
  const first = "Awak kata kita boleh susun syif.";
  const second = "Saya rasa kedai kecil masih perlukan lebih ramai pekerja.";
  const generate = createOpponent({ model: "fixture", chat: async () =>
    reply({ language: "ms", text: `${first} ${second} [1, 'extra model text']` }) });
  const result = await generate(input({ language: "ms" }), "hybrid");
  assert.equal(result.move?.text, `${first} ${second}`);
});

test("hybrid analyzes a three-language turn without changing the selected reply language", async () => {
  const source = "Saya rasa syif boleh diatur";
  const replies = {
    en: "Rotating shifts may help, but the shop still needs enough people for Friday.",
    ms: "Syif bergilir boleh membantu, tapi kedai masih kena ada pekerja yang cukup pada hari Jumaat.",
    ko: "교대로 근무해도 금요일에 응대할 직원은 충분해야 해요.",
  };
  const analysisInputs = [];
  const prompts = [];
  const generate = createOpponent({
    model: "fixture",
    analyze: async (value) => {
      analysisInputs.push(value);
      return { analysis: { mining: {
        source: "llm_fallback", value: { claim: { start: 0, end: source.length, text: source }, reasons: [], evidence: [] },
      } }, fallbackEvents: [] };
    },
    chat: async (messages) => {
      if (messages[0].content.startsWith("Classify")) return { stance: "disagree" };
      const prompt = JSON.parse(messages[1].content);
      prompts.push(prompt);
      return reply({ language: prompt.language, text: replies[prompt.language] });
    },
  });
  for (const language of Object.keys(replies)) {
    const context = input({ language, transcript: [entry("agree", mixedTurn)] });
    for (const condition of ["hybrid", "llm_only"]) {
      const result = await generate(context, condition);
      assert.equal(result.move?.text, replies[language]);
      const prompt = prompts.at(-1);
      assert.equal(prompt.history[0].text, mixedTurn);
      assert.equal(prompt.language, language);
      assert.equal(prompt.structured?.claim.text, condition === "hybrid" ? source : undefined);
    }
  }
  assert.equal(analysisInputs.length, 3);
  assert.ok(analysisInputs.every(({ language, turn }) => language === "mixed" && turn.text === mixedTurn));
  assert.equal(turnLanguage("Saya setuju, but our workload is heavy.", "ko"), "mixed");
});

test("a reply that switches away from the selected language is rewritten", async () => {
  const calls = [];
  const generate = createOpponent({
    model: "fixture", chat: async (messages) => {
      if (messages[0].content.startsWith("Classify")) return { stance: "disagree" };
      calls.push(messages);
      return reply({
        language: "ms",
        text: calls.length === 1 ? "Saya faham. But we still need enough staff." : "Saya faham, tapi kita masih perlukan pekerja yang cukup.",
      });
    },
  });
  const result = await generate(input({ language: "ms", transcript: [entry("agree", mixedTurn)] }), "llm_only");
  assert.match(calls[1][0].content, /Rewrite your reply entirely in Malay/);
  assert.equal(result.move?.text, "Saya faham, tapi kita masih perlukan pekerja yang cukup.");
  assert.equal(followsReplyLanguage("Saya masih tak setuju. We should keep Friday open.", "ms"), false);
});

test("local mixed-language mining restores exact spans from the model's excerpt selections", async () => {
  const client = localOpponent({ RAGEBAIT_OLLAMA_MODEL: "qwen3:4b" }, async (_, request) => {
    const { messages } = JSON.parse(request.body);
    const payload = JSON.parse(messages[1].content);
    let content;
    if (payload.excerpts) {
      assert.deepEqual(payload.excerpts.map(({ text }) => text), [
        "Saya rasa syif boleh diatur", "but customers still need help.", "금요일에도 가게는 열어야 해요.",
      ]);
      content = { claim: 1, reasons: [3], evidence: [] };
    } else if (messages[0].content.startsWith("Classify")) {
      content = { stance: "disagree" };
    } else {
      const span = payload.structured.reasons[0];
      assert.equal(mixedTurn.slice(span.start, span.end), "금요일에도 가게는 열어야 해요.");
      content = reply({ language: "ms", text: "Saya rasa syif saja tak cukup kalau customers masih perlukan bantuan." });
    }
    return Response.json({ message: { content: JSON.stringify(content) } });
  });
  const result = await client.generate(input({ language: "ms", transcript: [entry("agree", mixedTurn)] }), "hybrid");
  assert.equal(result.event.analysis, "llm_fallback");
  assert.equal(result.event.fallbackEvents[0].outcome, "used");
  assert.match(result.move?.text, /pelanggan/);
});

test("the scripted opponent replies in the selected language without copying a mixed argument", async () => {
  for (const language of ["en", "ms", "ko"]) {
    const services = matchServices({ mode: "fixture", language, intensity: "casual", retrieval: false });
    const match = await createMatch({ ...settings, motion: localizedMotions(language)[0], language }, services);
    const review = await playMove(match, { kind: "argument", text: mixedTurn }, services);
    assert.equal(review.transcript[0].text, mixedTurn);
    const response = review.transcript[1].text;
    assert.equal(followsReplyLanguage(response, language), true);
    assert.doesNotMatch(response, /“|customers still need help|금요일에도/);
  }
});

test("only an allowed whole-match concession ends a game, and agreement with a point continues", async () => {
  let candidate = reply({ text: "I concede the meeting point, but coverage still matters." });
  const generate = createOpponent({ chat: async () => candidate, model: "fixture" });
  const services = matchServices({ mode: "hybrid", language: "en", intensity: "casual" }, async (_, request) =>
    Response.json(await generate(readOpponentContext(JSON.parse(request.body)), "hybrid")));
  let match = await createMatch({ ...settings, difficulty: "easy" }, services);
  for (let round = 1; round <= 2; round++) {
    match = await playMove(match, { kind: "argument", text: playerArg }, services);
    assert.equal(match.phase, "review");
    match = await continueMatch(match, services);
  }
  candidate = { kind: "concede", side: "disagree", language: "en" };
  for (const difficulty of ["easy", "medium", "warrior"]) {
    const early = await generate(input({ difficulty }), "hybrid");
    assert.equal(early.move, null);
    const later = await generate(input({ difficulty, round: 3, transcript: match.transcript.concat(entry("agree", playerArg, 3)) }), "hybrid");
    assert.equal(later.move?.kind ?? null, difficulty === "easy" ? "concede" : null);
  }
  match = await playMove(match, { kind: "argument", text: playerArg }, services);
  assert.equal(match.outcome.method, "concession");
  assert.equal(match.outcome.winner, "agree");
});

test("a Qwen3 failure falls back in gameplay and visibly marks the transcript entry", async () => {
  const services = matchServices({ mode: "hybrid", language: "en", intensity: "casual" },
    async () => Response.json({ move: null, event: { outcome: "model_unavailable" } }));
  const match = await createMatch({ ...settings, player: "disagree" }, services);
  assert.equal(match.transcript[0].side, "agree");
  assert.equal(match.transcript[0].source, "fixture_fallback");
});

test("custom motion requests keep the entered topic and handle model unavailability", async () => {
  const title = "Public libraries should lend tools as well as books.";
  const custom = readOpponentContext({
    motion: title, motionId: "custom", player: "agree", round: 1, debateMode: "debater",
    intensity: "casual", language: "en", turnMinutes: 1, transcript: [],
  });
  const services = matchServices({ mode: "hybrid", language: "en", intensity: "casual" }, async (_, request) => {
    const { motion, motionId } = JSON.parse(request.body);
    assert.equal(motion, title);
    assert.equal(motionId, "custom");
    return Response.json({}, { status: 503 });
  });
  const move = await services.opponent(custom);
  assert.equal(move.source, "fixture_fallback");
  assert.equal(move.passed, true);
  const exchange = [entry("agree", "Shared tools cost less per user."), entry("disagree", "Repairs add costs for the library.")];
  const context = { ...custom, transcript: exchange };
  const judgment = await services.judge(context, exchange);
  assert.equal(judgment.source, "fixture_fallback");
  const tiebreak = await services.breakTie(context, exchange);
  assert.equal(tiebreak.source, "fixture_fallback");
  const sameAsPreset = input({ motionId: "custom" });
  assert.equal(sameAsPreset.settings.motion.id, "custom");
});

test("Malay hybrid uses localized extraction and keeps the LLM-only call separate", async () => {
  const text = "Kerja empat hari boleh membantu pekerja.";
  const requests = [];
  const client = localOpponent({ RAGEBAIT_OLLAMA_MODEL: "qwen3:4b" }, async (_, request) => {
    const { messages } = JSON.parse(request.body);
    requests.push(JSON.parse(messages[1].content));
    const response = reply({ language: "ms", text: "Perkhidmatan pelanggan masih perlu dijaga." });
    return Response.json({ message: { content: JSON.stringify(response) } });
  });
  const context = input({ language: "ms", transcript: [entry("agree", text)] });
  const hybrid = await client.generate(context, "hybrid");
  const baseline = await client.generate(context, "llm_only");
  assert.equal(hybrid.event.analysis, "specialized");
  assert.deepEqual(hybrid.event.fallbackEvents, []);
  assert.equal(baseline.event.analysis, "not_requested");
  assert.equal(requests.length, 2);
  assert.ok(requests[0].structured);
  assert.equal(requests[1].structured, undefined);
});
