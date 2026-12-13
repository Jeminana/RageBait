import { appendFile, mkdir, open, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { contextFor, evaluatePair, experimentLocalChat, loadDataset, sha256, signalsFor, version } from "./experiment.mjs";

const [mode, outputArgument, flag] = process.argv.slice(2);
if (!["smoke", "full"].includes(mode) || !outputArgument || (flag && flag !== "--resume")) {
  throw new Error("Usage: node evaluation/argument-quality/run.mjs <smoke|full> <output.jsonl> [--resume]");
}

const output = resolve(outputArgument);
const practice = await loadDataset(true);
const dataset = mode === "smoke" ? practice : await loadDataset();
const sourcePaths = [
  "run.mjs", "experiment.mjs", "../../src/model-judge.ts", "../../src/game.ts", "../../src/retrieval.ts",
  "../../src/analysis/rules.ts", "../../src/analysis/pipeline.ts", "../../src/analysis/ollama-client.ts",
];
const codeDigests = Object.fromEntries(await Promise.all(sourcePaths.map(async (path) =>
  [path, sha256(await readFile(new URL(path, import.meta.url)))])));
const manifest = { type: "manifest", mode, version, dataset: dataset.version, digest: dataset.digest,
  practiceDigest: practice.digest, codeDigests, retry: "once with identical decoding", externalLookup: false };
const rowKey = ({ pairId, method, order, repeat, probe }) => JSON.stringify([pairId, method, order, repeat, probe]);

await mkdir(dirname(output), { recursive: true });
const lock = await open(`${output}.lock`, "wx");
try {
  const done = new Set();
  if (flag) {
    const rows = (await readFile(output, "utf8")).trim().split(/\r?\n/).map((line) => JSON.parse(line));
    if (JSON.stringify(rows.shift()) !== JSON.stringify(manifest)) throw new Error("Resume manifest does not match.");
    for (const row of rows) done.add(rowKey(row));
  }
  const chat = await experimentLocalChat();
  if (!flag) await writeFile(output, JSON.stringify(manifest) + "\n", { flag: "wx" });

  async function runPair(pair, jobs) {
    const context = contextFor(pair);
    const signals = await signalsFor(context);
    for (const job of jobs) {
      const key = rowKey({ pairId: pair.id, ...job });
      if (done.has(key)) continue;
      const row = await evaluatePair(pair, { ...job, context, signals, chat });
      await appendFile(output, JSON.stringify(row) + "\n");
      done.add(key);
      console.log(pair.id, job.method, job.order, row.status, row.prediction, Math.round(row.elapsedMs));
    }
  }

  for (const [index, pair] of dataset.pairs.entries()) {
    const orders = mode === "smoke" ? ["AD"] : index % 2 ? ["DA", "AD"] : ["AD", "DA"];
    const methods = index % 2 ? ["C", "B"] : ["B", "C"];
    const jobs = [{ method: "A", order: "AD", repeat: 0, probe: null }];
    for (const order of orders) {
      for (const method of methods) jobs.push({ method, order, repeat: 0, probe: null });
    }
    await runPair(pair, jobs);
  }

  if (mode === "full") {
    const seen = new Set();
    for (const pair of dataset.pairs) {
      if (seen.has(pair.category)) continue;
      seen.add(pair.category);
      await runPair(pair, ["B", "C"].map((method) => ({ method, order: "AD", repeat: 1, probe: null })));
    }
    const original = practice.pairs.find(({ lengthProbe }) => lengthProbe);
    const padded = { ...original, agree: `${original.agree} To repeat the same point, early notice lets volunteers plan care or work, which may prevent last-minute cancellations.` };
    for (const [probe, pair] of [["original", original], ["padded", padded]]) {
      await runPair(pair, ["B", "C"].map((method) => ({ method, order: "AD", repeat: 0, probe })));
    }
  }
} finally {
  await lock.close();
  await rm(`${output}.lock`);
}
