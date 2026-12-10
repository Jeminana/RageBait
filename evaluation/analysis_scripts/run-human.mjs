import { readFile } from "node:fs/promises";
import { analyzeHuman } from "./human-metrics.mjs";

try {
  const [, , responsesFile, candidatesFile] = process.argv;
  if (!responsesFile || !candidatesFile) throw new Error("Usage: run-human.mjs <consented-source.json> <model-candidates.jsonl>");
  const responses = JSON.parse(await readFile(responsesFile, "utf8"));
  const candidates = (await readFile(candidatesFile, "utf8")).trim().split(/\r?\n/)
    .map((line) => JSON.parse(line)).filter(({ type }) => type === "case");
  console.log(JSON.stringify(analyzeHuman(responses, candidates), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
