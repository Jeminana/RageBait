import { readFile } from "node:fs/promises";
import { stdin } from "node:process";
import { readInput } from "../../src/analysis/contract.ts";
import { ollamaSettings } from "../../src/analysis/ollama.ts";
import { localOpponent } from "../../server/opponent.mjs";
import { analyzeArgument } from "../../src/analysis/pipeline.ts";
import { analysisConfig } from "../../src/analysis/rules.ts";
import { scoreNlp } from "./nlp-metrics.mjs";
import { seed, validateSeed } from "./study-materials.mjs";

async function readJson(file) {
  if (file !== "-") return JSON.parse(await readFile(file, "utf8"));
  let text = "";
  stdin.setEncoding("utf8");
  for await (const chunk of stdin) text += chunk;
  return JSON.parse(text);
}

async function run() {
  const [, , mode, argument] = process.argv;
  const local = localOpponent();
  const fallback = local?.fallback;
  const runtime = { analysis: analysisConfig, fallback: local ? { model: local.model, ...ollamaSettings } : null };
  if (mode === "analyze" && argument) {
    const input = readInput(await readJson(argument));
    return { runtime, ...await analyzeArgument(input, { fallback }) };
  }
  if (mode !== "eval" || !["train", "dev", "test", "all"].includes(argument)) {
    throw new Error("Usage: run-nlp.mjs analyze <JSON file|-> | eval <train|dev|test|all>");
  }
  validateSeed(seed);
  const cases = [];
  for (const { id, topic, split, text, labels: gold, prior } of seed.annotations) {
    if (split === "pilot" || (argument !== "all" && split !== argument)) continue;
    const input = {
      language: "en",
      motion: seed.topics.find(({ id }) => id === topic).motions[0],
      turn: { id, side: "agree", text },
      history: [{ id: `${id}-prior`, side: "agree", text: prior }],
    };
    cases.push({ id, topic, split, text, gold, output: await analyzeArgument(input, { fallback }) });
  }
  return { dataset: seed.version, split: argument, synthetic: true, runtime, metrics: scoreNlp(cases), cases };
}

try {
  console.log(JSON.stringify(await run(), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
