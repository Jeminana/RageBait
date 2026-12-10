import { mkdir, open, readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname } from "node:path";
import { localOpponent } from "../../server/opponent.mjs";
import { ollamaSettings } from "../../src/analysis/ollama.ts";
import { analysisConfig } from "../../src/analysis/rules.ts";
import { judgeSettings } from "../../src/model-judge.ts";
import { generationSettings, readOpponentContext } from "../../src/opponent.ts";
import { scoreRetrieval } from "./retrieval-metrics.mjs";
import { blindCandidates, candidateInputs, generateCandidate, planMetadata, summarizeCandidates } from "./model-study.mjs";

async function run() {
  const [, , command, file, study, participantId, ...itemIds] = process.argv;
  if (!file || !["generate", "blind", "summary", "repair-judges"].includes(command)) {
    throw new Error("Usage: run-study.mjs generate <output.jsonl> | summary <output.jsonl> | blind <output.jsonl> <H1|H2|H4> <participant> <item IDs...> | repair-judges <run.jsonl> <new.jsonl>");
  }
  if (command === "generate") {
    const model = localOpponent();
    if (!model) throw new Error("Configure a local Qwen3 model before running the study.");
    await mkdir(dirname(file), { recursive: true });
    const output = await open(file, "wx");
    try {
      const inputs = candidateInputs();
      const inputsDigest = createHash("sha256").update(JSON.stringify(inputs)).digest("hex");
      const templateDigest = createHash("sha256").update(await readFile(new URL("../../scripts/qwen3-chat.jinja", import.meta.url))).digest("hex");
      const plan = { type: "plan", plan: { ...planMetadata, inputsDigest }, model: model.model,
        modelDigest: process.env.RAGEBAIT_MODEL_DIGEST ?? null, templateDigest, analysisConfig, fallbackSettings: ollamaSettings, generationSettings, judgeSettings };
      await output.writeFile(`${JSON.stringify(plan)}\n`);
      for (const input of inputs) {
        const record = await generateCandidate(model, input);
        await output.writeFile(`${JSON.stringify({ type: "case", ...record })}\n`);
        console.error(`Generated ${input.number}/030 (${input.language}, ${input.group})`);
      }
    } finally {
      await output.close();
    }
  }
  const [header, ...records] = (await readFile(file, "utf8")).trim().split(/\r?\n/).map((line) => JSON.parse(line));
  if (header.type !== "plan" || records.some(({ type }) => type !== "case")) throw new Error("Expected a RageBait study report.");
  if (command === "blind") return blindCandidates({ ...header, records }, study, participantId, itemIds);
  if (command === "repair-judges") {
    const model = localOpponent();
    if (!study || !model || model.model !== header.model || !header.modelDigest ||
        header.modelDigest !== process.env.RAGEBAIT_MODEL_DIGEST || header.judgeSettings.promptVersion !== judgeSettings.promptVersion) {
      throw new Error("Provide a new output path and use the model digest and judge prompt from the original run.");
    }
    const recovered = [];
    for (const { H1, H2 } of records) {
      if (H1.judge || !H1.exchange) continue;
      H1.judge = await model.judge(readOpponentContext({ ...H2.input, transcript: H1.exchange }));
      if (H1.judge) recovered.push(H1.id);
    }
    const output = await open(study, "wx");
    try {
      const plan = { ...header, judgeRecovery: { version: judgeSettings.validationVersion, recovered } };
      await output.writeFile([plan, ...records].map((row) => JSON.stringify(row)).join("\n") + "\n");
    } finally {
      await output.close();
    }
    return { recovered, remainingUnscored: records.filter(({ H1 }) => !H1.judge).length };
  }
  const retrieval = scoreRetrieval(records.map(({ H4 }) => ({
    relevantIds: H4.references.map(({ id }) => id), retrievedIds: H4.runs[1].event.sourceIds, citations: [],
  })));
  return { ...header, records: records.length, expected: candidateInputs().length, ...summarizeCandidates(records), retrieval };
}

try {
  console.log(JSON.stringify(await run(), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
