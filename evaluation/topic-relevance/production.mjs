import { performance } from "node:perf_hooks";
import { stdin } from "node:process";
import { analyzeArgument } from "../../src/analysis/pipeline.ts";
import { analysisConfig, rulesAnalyzer } from "../../src/analysis/rules.ts";

let data = "";
stdin.setEncoding("utf8");
for await (const chunk of stdin) data += chunk;
const { mode, rows } = JSON.parse(data);
const results = [];
const makeInput = ({ id, motion, text, prior, opponent }) => ({
  language: "en",
  motion,
  turn: { id, side: "agree", text },
  history: [
    ...(prior ? [{ id: id + "-prior", side: "agree", text: prior }] : []),
    ...(opponent ? [{ id: id + "-opponent", side: "disagree", text: opponent }] : []),
  ],
});

if (mode === "relevance") rulesAnalyzer.relevance(makeInput(rows[0]));
for (const row of rows) {
  const input = makeInput(row);
  if (mode === "relevance") {
    // Time the production relevance handler alone. The pipeline independently
    // validates its output and applies the ordinary fallback routing.
    const start = performance.now();
    const primary = rulesAnalyzer.relevance(input);
    const ms = performance.now() - start;
    const { analysis, fallbackEvents } = await analyzeArgument(input);
    const { value, source } = analysis.relevance;
    if (source === "specialized" && value.label !== primary.label) {
      throw new Error(`Production handler and pipeline disagree for ${row.id}`);
    }
    results.push({ score: value?.motionScore, prediction: value?.label ?? "unavailable", ms, source, fallbackEvents });
  } else {
    results.push(await analyzeArgument(input));
  }
}
console.log(JSON.stringify({ threshold: analysisConfig.relevanceThreshold, results }));
