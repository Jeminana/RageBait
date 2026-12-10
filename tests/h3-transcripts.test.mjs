import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rmdir, unlink } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { h3TranscriptMiddleware } from "../server/h3-transcripts.mjs";

test("H3 transcripts require opt-in and keep evaluator permission private", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "ragebait-h3-"));
  const middleware = h3TranscriptMiddleware(directory);
  const server = createServer((request, response) => middleware(request, response, () => response.writeHead(404).end()));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    for (const file of await readdir(directory)) await unlink(join(directory, file));
    await rmdir(directory);
  });

  const url = `http://127.0.0.1:${server.address().port}/api/ragebait/h3-transcripts`;
  const record = {
    participantId: "P-00000001", itemId: "H3-001", saveTranscript: true, shareWithEvaluators: false,
    settings: { motionId: "workweek", player: "agree", difficulty: "medium", language: "en", engine: "fixture", intensity: null },
    transcript: [
      { kind: "argument", side: "agree", round: 1, text: "Teams can stagger their shifts.", privateField: "ignore" },
      { kind: "concede", side: "disagree", round: 1 },
    ],
  };
  const post = (body) => fetch(url, {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });

  assert.equal((await fetch(url)).status, 405);
  assert.equal((await post({ ...record, saveTranscript: false, shareWithEvaluators: true })).status, 400);
  assert.equal((await post({ ...record, saveTranscript: undefined })).status, 400);
  assert.equal((await post({ ...record, itemId: "../test" })).status, 400);
  assert.equal((await post({ ...record, transcript: record.transcript.slice(0, 1) })).status, 400);
  assert.deepEqual(await readdir(directory), []);

  const responses = await Promise.all([post(record), post(record)]);
  assert.deepEqual(responses.map((response) => response.status).sort(), [200, 201]);
  for (const response of responses) assert.deepEqual(await response.json(), { itemId: "H3-001" });
  assert.equal((await post({ ...record, shareWithEvaluators: true })).status, 409);
  const first = JSON.parse(await readFile(join(directory, "P-00000001-H3-001.json"), "utf8"));
  assert.equal(first.shareWithEvaluators, false);
  assert.equal(first.transcript[0].text, "Teams can stagger their shifts.");
  assert.equal(first.transcript[0].privateField, undefined);

  assert.equal((await post({ ...record, itemId: "H3-002", shareWithEvaluators: true })).status, 201);
  const second = JSON.parse(await readFile(join(directory, "P-00000001-H3-002.json"), "utf8"));
  assert.equal(second.shareWithEvaluators, true);
  assert.deepEqual((await readdir(directory)).sort(), ["P-00000001-H3-001.json", "P-00000001-H3-002.json"]);

  const [opening] = record.transcript;
  const response = { kind: "argument", side: "disagree", round: 1, text: "I would keep the current schedule." };
  assert.equal((await post({
    ...record, itemId: "H3-003",
    settings: { ...record.settings, difficulty: undefined, debateMode: "scholar" },
    transcript: [opening, response, { ...opening, round: "final" }, { ...response, round: "final" }],
  })).status, 201);
  const newMode = JSON.parse(await readFile(join(directory, "P-00000001-H3-003.json"), "utf8"));
  assert.equal(newMode.settings.debateMode, "scholar");
  assert.equal(newMode.settings.debateModeVersion, "debate-modes-1");
  assert.equal(newMode.settings.difficulty, undefined);
});
