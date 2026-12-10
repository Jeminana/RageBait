import assert from "node:assert/strict";
import { createServer } from "vite";
import { continueMatch, createMatch, playMove } from "../../src/game.ts";
import { localizedMotions } from "../../src/localized-motions.ts";
import { matchServices } from "../../src/opponent-client.ts";

const cases = [
  { language: "en", limit: 6, player: "agree", argument: [
    "An extra day off could give workers more time to recover. Teams could shorten recurring meetings and keep normal customer coverage.",
    "Customer coverage matters. Staggered days off make it possible to keep the office open five days while each person works four.",
    "Small teams may need exceptions. The default can allow them while larger teams test the shorter week and track their output.",
    "Compressing work into longer days defeats the purpose. Reducing low-value tasks is part of the proposal.",
    "A useful trial should check service, hours, and burnout. Teams can retain five days where a four-day schedule consistently fails those checks.",
    "The strongest objection is service coverage. Keep service hours and stagger shifts where possible, with exceptions for teams that cannot cover them.",
  ] },
  { language: "ko", limit: 1, player: "disagree", argument: ["주 4일 근무가 휴식에 도움이 되더라도, 소규모 팀은 고객 대응 시간을 유지하기 어려울 수 있습니다."] },
  { language: "ms", limit: 1, player: "agree", argument: ["Hari rehat tambahan boleh membantu pekerja pulih. Pasukan boleh menyusun syif supaya perkhidmatan pelanggan terus berjalan."] },
];

const app = await createServer({ server: { host: "127.0.0.1", port: 0, watch: null } });
try {
  await app.listen();
  const origin = `http://127.0.0.1:${app.httpServer.address().port}`;
  assert.equal((await fetch(origin)).status, 200);
  const { model } = await (await fetch(origin + "/api/ragebait/model")).json();
  assert.ok(model, "Configure a workspace-local Qwen3 model before the smoke match.");
  for (const { language, player, limit, argument } of cases) {
    const calls = [];
    const services = matchServices({ mode: language === "en" ? "hybrid" : "llm_only", language, intensity: "casual", retrieval: language === "en" },
      async (path, options) => {
        const response = await fetch(origin + path, options);
        const report = await response.clone().json();
        calls.push({ path, status: response.status, event: report.event });
        return response;
      });
    let match = await createMatch({
      language, player, motion: localizedMotions(language)[0], difficulty: "medium", feedback: "round",
    }, services);
    for (let index = 0; index < limit && match.phase !== "finished"; index++) {
      assert.equal(match.turn, player);
      match = await playMove(match, { kind: "argument", text: argument[index] }, services);
      assert.equal(match.results.length, index + 1);
      assert.deepEqual(match.transcript.slice(-2).map(({ side }) => side), ["agree", "disagree"]);
      const { source, round, scores } = match.results.at(-1);
      console.log(JSON.stringify({ language, round, scores, source, hp: match.hp, opponent: match.transcript.findLast(({ side }) => side !== player)?.source }));
      if (language === "en" && match.phase === "review") match = await continueMatch(match, services);
    }
    if (language === "en") {
      assert.equal(match.phase, "finished");
      assert.ok(match.transcript.some(({ source }) => source === "qwen3"));
      assert.ok(match.results.some(({ source }) => source === "qwen3"));
    }
    console.log(JSON.stringify({ language, model, checks: calls, outcome: match.phase === "finished" ? match.outcome : null }));
  }
} finally {
  await app.close();
}
