import { readFile } from "node:fs/promises";
import { stdin } from "node:process";
import { localOpponent } from "../../server/opponent.mjs";
import { generationSettings, readOpponentContext } from "../../src/opponent.ts";

try {
  const [, , filename, comparison] = process.argv;
  if (!filename || (comparison && comparison !== "--rag")) throw new Error("Usage: run-opponent.mjs <JSON file|-> [--rag]");
  const opponent = localOpponent();
  if (!opponent) throw new Error("Set RAGEBAIT_MODEL to the name of your local Qwen3 model.");
  stdin.setEncoding("utf8");
  let raw = "";
  if (filename === "-") {
    for await (const chunk of stdin) raw += chunk;
  } else {
    raw = await readFile(filename, "utf8");
  }
  const input = JSON.parse(raw);
  const context = readOpponentContext(input);
  const results = await opponent.compare(context, comparison === "--rag" ? "rag" : "structured");
  console.log(JSON.stringify({ input, comparison: comparison ? "rag" : "structured", model: opponent.model, generationSettings, results }, null, 2));
  if (results.some(({ move }) => !move)) process.exitCode = 1;
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
