import assert from "node:assert/strict";
import { mkdtemp, readFile, readdir, rmdir, unlink } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { bugReportMiddleware, feedbackMiddleware } from "../server/bug-reports.mjs";

test("the report endpoint saves one private file per submission ID and validates requests", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "ragebait-reports-"));
  const middleware = bugReportMiddleware(folder);
  const server = createServer((request, response) => middleware(request, response, () => {
    response.writeHead(404).end();
  }));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    for (const file of await readdir(folder)) await unlink(join(folder, file));
    await rmdir(folder);
  });
  const url = `http://127.0.0.1:${server.address().port}/api/ragebait/bug-reports`;
  const id = "0123456789abcdef0123456789abcdef";
  const report = {
    id,
    description: " The round button did not advance. ",
    transcript: "Do not save this text.",
    context: {
      screen: "debate", language: "ms", engine: "hybrid", motionId: "workweek", difficulty: "medium",
      round: 2, phase: "review", transcript: "Do not save this text either.",
    },
  };
  const post = (value, headers = {}) => fetch(url, {
    method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(value),
  });

  assert.equal((await fetch(url)).status, 405);
  assert.equal((await post(report, { "sec-fetch-site": "cross-site" })).status, 403);
  assert.equal((await post(report, { "content-type": "text/plain" })).status, 415);
  for (const invalid of [{ ...report, id: "../test" }, { ...report, description: " " }, { ...report, description: "x".repeat(2001) }]) {
    assert.equal((await post(invalid)).status, 400);
  }
  const responses = await Promise.all([post(report), post(report)]);
  for (const response of responses) {
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { id });
  }
  assert.equal((await post({ ...report, description: "Second request with the same ID" })).status, 201);
  assert.deepEqual(await readdir(folder), [`${id}.json`]);
  const saved = JSON.parse(await readFile(join(folder, `${id}.json`), "utf8"));
  assert.equal(saved.id, id);
  assert.equal(saved.description, "The round button did not advance.");
  assert.ok(Date.parse(saved.reportedAt));
  assert.deepEqual(saved.context, {
    screen: "debate", language: "ms", engine: "hybrid", motionId: "workweek",
    difficulty: "medium", round: 2, phase: "review",
  });
});

test("general feedback uses its own route and storage", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "ragebait-submissions-"));
  const bugs = join(folder, "bugs");
  const feedback = join(folder, "feedback");
  const bugRoute = bugReportMiddleware(bugs);
  const feedbackRoute = feedbackMiddleware(feedback);
  const server = createServer((request, response) => bugRoute(request, response, () =>
    feedbackRoute(request, response, () => response.writeHead(404).end())));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    for (const directory of [bugs, feedback]) {
      const files = await readdir(directory).catch((error) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      if (!files) continue;
      for (const file of files) await unlink(join(directory, file));
      await rmdir(directory);
    }
    await rmdir(folder);
  });

  const root = `http://127.0.0.1:${server.address().port}/api/ragebait/`;
  const id = "0123456789abcdef0123456789abcdef";
  for (const [route, description, directory] of [
    ["bug-reports", "Continue did not work.", bugs],
    ["feedback", "The round guidance was helpful.", feedback],
  ]) {
    const response = await fetch(root + route, {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, description, context: { screen: "results", language: "en" } }),
    });
    assert.equal(response.status, 201);
    const saved = JSON.parse(await readFile(join(directory, `${id}.json`), "utf8"));
    assert.equal(saved.description, description);
  }
  assert.equal((await fetch(root + "feedback")).status, 405);
});
