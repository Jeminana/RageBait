import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { localizedMotions } from "../../src/localized-motions.ts";
import { languages, readOpponentContext } from "../../src/opponent.ts";
import { setupSources } from "../../src/retrieval.ts";
import { responseOrder } from "./study-materials.mjs";

const plan = JSON.parse(readFileSync(new URL("../datasets/model-candidates.json", import.meta.url), "utf8"));
const fingerprint = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
export const planMetadata = { version: plan.version, digest: fingerprint(plan) };

const alternateMotions = {
  workweek: {
    en: "A four-day workweek should remain optional.",
    ko: "주 4일 근무제는 각 사업장이 선택하도록 해야 한다.",
    ms: "Minggu kerja empat hari patut kekal sebagai pilihan.",
  },
  phones: {
    en: "Classroom phone use should be managed case by case.",
    ko: "수업 중 휴대전화 사용은 상황에 따라 허용 여부를 정해야 한다.",
    ms: "Penggunaan telefon di dalam kelas patut diurus mengikut keadaan.",
  },
  feeds: {
    en: "Social feeds should keep ranked or selectable ordering.",
    ko: "소셜 미디어는 순위형 피드나 정렬 방식을 선택하는 기능을 유지해야 한다.",
    ms: "Suapan media sosial patut mengekalkan susunan berdasarkan kedudukan atau pilihan pengguna.",
  },
};

export function candidateInputs() {
  let index = 0;
  return languages.flatMap((language) => plan.cases.map((row) => {
    index++;
    const motion = localizedMotions(language).find(({ id }) => id === row.topic);
    const title = row.player === "agree" ? motion.title : alternateMotions[row.topic][language];
    const context = (text) => ({
      motion: title, motionId: motion.id, player: "agree", language, round: 1,
      difficulty: "medium", intensity: "casual", retrieval: false,
      transcript: [{ kind: "argument", side: "agree", round: 1, text }],
    });
    return { number: String(index).padStart(3, "0"), group: row.id, language, topic: row.topic,
      h2: context(row[language][0]), h4: context(row[language][1]), references: setupSources(row.topic) };
  }));
}

export async function generateCandidate(model, candidate) {
  const { h2, h4, number, references } = candidate;
  const comparison = await model.compare(readOpponentContext(h2), "structured");
  const retrieval = await model.compare(readOpponentContext(h4), "rag");
  const hybrid = comparison[0].move;
  let judge = null;
  let exchange = null;
  if (hybrid?.kind === "argument") {
    const player = h2.transcript[0];
    const response = { ...hybrid, side: "disagree", round: 1 };
    exchange = [player, response];
    try {
      judge = await model.judge(readOpponentContext({ ...h2, transcript: exchange }));
    } catch {
      // Preserve the generated pair for review if the judge endpoint is offline.
    }
  }
  return {
    group: candidate.group, language: candidate.language, topic: candidate.topic,
    H1: { id: `H1-${number}`, inputHash: fingerprint(h2), exchange, judge },
    H2: { id: `H2-${number}`, inputHash: fingerprint(h2), input: h2, runs: comparison },
    H4: { id: `H4-${number}`, inputHash: fingerprint(h4), input: h4, runs: retrieval, references },
  };
}

const hasPair = (item) => item.runs.every(({ move }) => move?.kind === "argument");
const mean = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;

export function summarizeCandidates(records) {
  const byLanguage = Object.fromEntries(languages.map((language) => {
    const rows = records.filter((record) => record.language === language);
    return [language, { inputs: rows.length, h1: rows.filter(({ H1 }) => H1.judge).length,
      h2: rows.filter(({ H2 }) => hasPair(H2)).length, h4: rows.filter(({ H4 }) => hasPair(H4)).length }];
  }));
  const summary = (field) => {
    const paired = records.map((record) => record[field]);
    return {
      inputs: paired.length, completePairs: paired.filter(hasPair).length,
      arms: [0, 1].map((index) => {
        const runs = paired.map(({ runs }) => runs[index]);
        return {
          condition: runs[0]?.event.condition ?? null, retrieval: runs[0]?.retrieval ?? null,
          generated: runs.filter(({ move }) => move?.kind === "argument").length,
          missing: runs.filter(({ move }) => move?.kind !== "argument").length,
          extractionFallbacks: runs.filter(({ event }) => event.analysis === "llm_fallback").length,
          extractionUnavailable: runs.filter(({ event }) => event.analysis === "unavailable").length,
          meanGenerationMs: mean(runs.filter(({ move }) => move?.kind === "argument").map(({ event }) => event.generationMs)),
        };
      }),
    };
  };
  const rag = records.map(({ H4 }) => H4);
  return {
    byLanguage, H1: { inputs: records.length, scored: records.filter(({ H1 }) => H1.judge).length },
    E5_E7: summary("H2"), E8: { ...summary("H4"),
      referenceHits: rag.filter(({ runs, references }) => references.some(({ id }) => runs[1].event.sourceIds.includes(id))).length,
      returnedCitations: rag.reduce((count, { runs }) => count + (runs[1].move?.citations?.length ?? 0), 0) },
  };
}

export function blindCandidates(report, study, participantId, itemIds) {
  if (!["H1", "H2", "H4"].includes(study) || !/^P-[0-9A-F]{8}$/.test(participantId) ||
      new Set(itemIds).size !== itemIds.length || itemIds.length === 0) throw new Error("Supply a study, participant code and distinct assigned item IDs.");
  const records = new Map(report.records.map((row) => [row[study].id, row]));
  const items = itemIds.map((itemId) => {
    const row = records.get(itemId);
    if (!row) throw new Error(`Unknown study item: ${itemId}`);
    const { id, exchange, input, runs, references } = row[study];
    const item = { itemId: id, language: row.language, motion: input?.motion ?? row.H2.input.motion };
    if (study === "H1") {
      if (!exchange || !row.H1.judge) throw new Error(`Missing judge or argument pair: ${id}`);
      return { ...item, context: [], arguments: { agree: exchange[0].text, disagree: exchange[1].text } };
    }
    if (!hasPair(row[study])) throw new Error(`Missing response in ${id}`);
    const ordered = responseOrder({ id, responses: runs }, participantId);
    const responses = ordered.map(({ move }, index) => ({
      label: index ? "B" : "A", text: move.text,
      ...(study === "H4" && { citations: (move.citations ?? []).map(({ source, claim, quote }, citationIndex) => ({
        id: `C${citationIndex + 1}`, title: source.title, url: source.url, claim, quote,
      })) }),
    }));
    return {
      ...item, context: input.transcript, responses,
      ...(study === "H4" && { references: references.map(({ id, title, url, excerpt }) => ({ id, title, url, excerpt })) }),
    };
  });
  return { study, participantId, version: report.plan.version, candidate: true, items };
}
