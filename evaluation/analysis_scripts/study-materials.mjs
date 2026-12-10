import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const seed = JSON.parse(readFileSync(new URL("../datasets/study-seed.json", import.meta.url), "utf8"));

const splits = ["train", "dev", "test", "pilot"];
const studies = ["H1", "H2", "H3", "H4"];
const participantPattern = /^P-[0-9A-F]{8}$/;
const itemPattern = /^H[1-4]-\d{3,}$/;
const fallacies = ["none", "straw_man", "slippery_slope", "false_dilemma", "ad_hominem", "uncertain"];
const normalized = (motion) => motion.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const nonempty = (value) => typeof value === "string" && Boolean(value.trim());

function unique(entries, label) {
  const byId = new Map();
  for (const entry of entries) {
    if (!nonempty(entry.id) || byId.has(entry.id)) throw new Error(`Missing or duplicate ${label} ID: ${entry.id}`);
    byId.set(entry.id, entry);
  }
  return byId;
}

export function validateSeed(data) {
  const topics = unique(data.topics, "topic");
  const motions = new Map();
  for (const { id, split, motions: aliases } of topics.values()) {
    if (!splits.includes(split) || !aliases?.length || aliases.some((alias) => !nonempty(alias))) {
      throw new Error(`Missing topic split or motion: ${id}`);
    }
    for (const alias of aliases) {
      const key = normalized(alias);
      const owner = motions.get(key);
      if (owner && owner !== id) throw new Error(`Motion belongs to multiple topic families: ${alias}`);
      motions.set(key, id);
    }
  }
  for (const { id, split, topic, prior, text, labels } of unique(data.annotations, "annotation").values()) {
    if (topics.get(topic)?.split !== split || !splits.includes(split)) throw new Error(`Topic split overlap or mismatch: ${id}`);
    const validQuote = (quote) => nonempty(quote) && text.includes(quote);
    if (!nonempty(prior) || !nonempty(text) ||
        !fallacies.includes(labels?.fallacy) ||
        !["consistent", "contradiction", "neutral", "uncertain"].includes(labels?.consistency) ||
        !["relevant", "off_topic", "uncertain"].includes(labels?.relevance) ||
        !(labels.claim === null || validQuote(labels.claim)) ||
        !(["none", "uncertain"].includes(labels.fallacy) ? labels.fallacyQuote === null : validQuote(labels.fallacyQuote)) ||
        ![labels.reasons, labels.evidence].every((spans) => Array.isArray(spans) && spans.every(validQuote))) {
      throw new Error(`Missing or invalid annotation label or span: ${id}`);
    }
  }
  const items = unique(data.items, "study item");
  for (const item of items.values()) {
    if (!itemPattern.test(item.id) || topics.get(item.topic)?.split !== "pilot" ||
        !["en", "ko", "ms"].includes(item.language) ||
        !item.context?.length || !item.context.every(nonempty)) {
      throw new Error(`Invalid pilot item or topic: ${item.id}`);
    }
    const study = item.id.slice(0, 2);
    if (study === "H1" && ![item.arguments?.agree, item.arguments?.disagree].every(nonempty)) {
      throw new Error(`Missing H1 argument: ${item.id}`);
    }
    if (study === "H2" || study === "H4") {
      const expected = study === "H2" ? ["structured", "llm_only"] : ["rag_on", "rag_off"];
      if (item.responses?.length !== 2 || !expected.every((condition) =>
        item.responses.some((response) => response.condition === condition && nonempty(response.text)))) {
        throw new Error(`Missing paired response: ${item.id}`);
      }
    }
    if (study === "H4") {
      const references = unique(item.references, "source");
      for (const response of item.responses) {
        for (const citation of unique(response.citations, "citation").values()) {
          if (!references.has(citation.sourceId) || !nonempty(citation.claim) || !response.text.includes(citation.claim)) {
            throw new Error(`Citation has no source or claim span: ${citation.id}`);
          }
        }
      }
    }
  }
  for (const study of studies) {
    if (!data.items.some(({ id }) => id.startsWith(study))) throw new Error(`Missing pilot item for ${study}`);
  }
}

export function responseOrder(item, participantId) {
  const digest = createHash("sha256").update(`${item.id}:${participantId}`).digest();
  return digest[0] % 2 ? [...item.responses].reverse() : item.responses;
}

export function pilotPacket(study, participantId, data = seed) {
  if (!studies.includes(study) || !participantPattern.test(participantId)) {
    throw new Error("Supply H1, H2, H3 or H4 and a study code such as P-00000001.");
  }
  validateSeed(data);
  const items = data.items.filter(({ id }) => id.startsWith(study)).map((item) => {
    const { id: itemId, language, context } = item;
    const base = { itemId, language, context };
    if (study === "H3") return base;
    const motion = data.topics.find(({ id }) => id === item.topic).motions[0];
    if (study === "H1") {
      return { ...base, motion, arguments: { agree: item.arguments.agree, disagree: item.arguments.disagree } };
    }
    const responses = responseOrder(item, participantId).map((response, index) => ({
      label: index === 0 ? "A" : "B",
      text: response.text,
      ...(study === "H4" && { citations: response.citations.map(({ id, sourceId, claim }) => ({ id, sourceId, claim })) }),
    }));
    const packet = { ...base, motion, responses };
    return study === "H4"
      ? { ...packet, references: item.references.map(({ id, title, text }) => ({ id, title, text })) }
      : packet;
  });
  return { version: data.version, synthetic: true, study, participantId, items };
}

const rating = (value) => Number.isInteger(value) && value >= 1 && value <= 5 ? value : null;
const ratings = (source, keys) => Object.fromEntries(keys.map((key) => [key, rating(source?.[key])]));
const option = (value, options) => options.includes(value) ? value : null;
const safeCode = (value) => typeof value === "string" && /^[A-Za-z0-9._-]{1,40}$/.test(value) ? value : null;
const rubricH1 = ["logic", "counterargument", "relevance", "consistency", "support"];
const rubricH2 = ["logic", "relevance", "counterargument", "context", "naturalness", "persuasiveness"];
const emotions = ["comfort", "frustration", "anger", "relaxation"];
const experience = ["entertaining", "expressing", "understood", "challenging", "fair", "specialMoves", "satisfied", "practice", "replay"];
const responseLabels = ["A", "B"];
const rows = (value) => Array.isArray(value) ? value : [];

function exportAnswers(study, answers, freeTextReviewed) {
  const reviewed = (value) => freeTextReviewed === true && typeof value === "string" ? value : null;
  if (study === "H1") {
    return { agree: ratings(answers.agree, rubricH1), disagree: ratings(answers.disagree, rubricH1), notes: reviewed(answers.notes) };
  }
  if (study === "H2") {
    return { a: ratings(answers.a, rubricH2), b: ratings(answers.b, rubricH2),
      preference: option(answers.preference, ["A", "B", "Equal"]), notes: reviewed(answers.notes) };
  }
  if (study === "H3") {
    const { motionId, difficulty, language, intensity, build, finished } = answers.settings ?? {};
    return { pre: ratings(answers.pre, emotions), post: ratings(answers.post, emotions),
      experience: ratings(answers.experience, experience), frustrations: reviewed(answers.frustrations),
      suggestions: reviewed(answers.suggestions),
      settings: { motionId: safeCode(motionId), difficulty: option(difficulty, ["easy", "medium", "warrior"]),
        language: option(language, ["en", "ko", "ms"]), intensity: option(intensity, ["respectful", "casual", "heated"]),
        build: safeCode(build), finished: typeof finished === "boolean" ? finished : null } };
  }
  const claimKey = (row) => ({
    response: option(row.response, responseLabels),
    claimId: typeof row.claimId === "string" && /^\d{2,3}$/.test(row.claimId) ? row.claimId : null,
  });
  return {
    claims: rows(answers.claims).map((row) => ({ ...claimKey(row), claim: reviewed(row.claim),
      verdict: option(row.verdict, ["Supported", "Contradicted", "Unclear"]), evidence: reviewed(row.evidence) })),
    citations: rows(answers.citations).map((row) => ({ ...claimKey(row), citationId: safeCode(row.citationId),
      verdict: option(row.verdict, ["Supports", "Does not support", "Unavailable"]), evidence: reviewed(row.evidence) })),
    relevance: ratings(answers.relevance, ["a", "b"]),
  };
}

export function exportConsentedResponses(records) {
  const exported = [];
  const seen = new Set();
  for (const record of records) {
    if (record.consented !== true) continue;
    const { participantId, study, itemId, consentVersion, answers, freeTextReviewed } = record;
    if (!participantPattern.test(participantId) || !studies.includes(study) ||
        !itemPattern.test(itemId) || !itemId.startsWith(study) || !safeCode(consentVersion)) {
      throw new Error("Consented record needs a valid participant, study, item, and consent version.");
    }
    const key = `${participantId}/${itemId}`;
    if (seen.has(key)) throw new Error(`Duplicate consented response: ${key}`);
    seen.add(key);
    exported.push({ participantId, study, itemId, consentVersion,
      answers: exportAnswers(study, answers ?? {}, freeTextReviewed) });
  }
  return exported;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [, , study, participantId] = process.argv;
    console.log(JSON.stringify(pilotPacket(study, participantId), null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
