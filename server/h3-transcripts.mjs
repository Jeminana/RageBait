import { mkdir, open, readFile, rename, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";
import { rules, sides } from "../src/game.ts";
import { h3SessionPattern, participantCodePattern } from "../src/h3-transcript.ts";
import { motions } from "../src/motions.ts";
import { conditions, intensities, languages } from "../src/opponent.ts";
import { debateModeVersion, isDebateMode, modeIntensity } from "../src/debate-modes.ts";
import { readBody, send } from "./http.mjs";

const motionIds = new Set(motions.map((motion) => motion.id));

function parseTranscript(body) {
  const { participantId, itemId, saveTranscript, shareWithEvaluators, settings, transcript } = body ?? {};
  const { motionId, player, difficulty, debateMode, language, engine, intensity } = settings ?? {};
  if (saveTranscript !== true || typeof shareWithEvaluators !== "boolean" ||
      typeof participantId !== "string" || !participantCodePattern.test(participantId) ||
      typeof itemId !== "string" || !h3SessionPattern.test(itemId) ||
      !motionIds.has(motionId) || !sides.includes(player) || !languages.includes(language) ||
      !(debateMode === undefined ? ["easy", "medium", "warrior"].includes(difficulty) : isDebateMode(debateMode) && difficulty === undefined) ||
      !(engine === "fixture" ? intensity === null : conditions.includes(engine) && intensities.includes(intensity)) ||
      !Array.isArray(transcript) || !transcript.length || transcript.length > 2 * (rules.regularRounds + 1)) {
    throw new Error("Invalid H3 transcript submission.");
  }
  const entries = transcript.map((entry, index) => {
    const { kind, round, side, text } = entry ?? {};
    const roundNumber = Math.floor(index / sides.length) + 1;
    const prior = transcript[index - 1];
    const earlyFinal = round === "final" && roundNumber >= 2 &&
      (side === "agree" ? index >= transcript.length - 2 : index === transcript.length - 1 && prior?.round === "final");
    const expectedRound = roundNumber > rules.regularRounds ? "final" : roundNumber;
    const continuesExchange = side === "agree" || prior?.round === round;
    if (side === sides[index % sides.length] && continuesExchange && (round === expectedRound || earlyFinal)) {
      if (kind === "concede" && index === transcript.length - 1) return { kind, round, side };
      if (kind === "argument" && typeof text === "string" && text.trim() && text.length <= 1800) {
        return { kind, round, side, text };
      }
    }
    throw new Error("Invalid transcript entry.");
  });
  const last = entries.at(-1);
  if (last.kind === "argument" && (last.side !== "disagree" || ![rules.regularRounds, "final"].includes(last.round))) {
    throw new Error("The match is incomplete.");
  }
  return {
    study: "H3", participantId, itemId, transcriptConsentVersion: "h3-transcript-v1", saveTranscript, shareWithEvaluators,
    settings: { motionId, player, ...(debateMode === undefined ? { difficulty } : { debateMode, debateModeVersion }),
      language, engine, intensity: intensity === null ? null : modeIntensity(debateMode, intensity) }, transcript: entries,
  };
}

async function saveTranscriptFile(directory, record) {
  const destination = join(directory, `${record.participantId}-${record.itemId}.json`);
  const temporary = `${destination}.tmp`;
  await mkdir(directory, { recursive: true, mode: 0o700 });
  // Reserve this session until the complete record can be published by rename.
  const file = await open(temporary, "wx", 0o600);
  let published = false;
  try {
    const previous = await readFile(destination, "utf8").catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (previous !== null) {
      const existing = JSON.parse(previous);
      delete existing.savedAt;
      return JSON.stringify(existing) === JSON.stringify(record) ? 200 : 409;
    }
    const saved = { ...record, savedAt: new Date().toISOString() };
    await file.writeFile(`${JSON.stringify(saved, null, 2)}\n`);
    await file.close();
    await rename(temporary, destination);
    published = true;
    return 201;
  } finally {
    await file.close();
    if (!published) await unlink(temporary);
  }
}

export function h3TranscriptMiddleware(directory = resolve(".ragebait-runtime", "h3-transcripts")) {
  const pending = new Map();
  return async (request, response, next) => {
    if (request.url?.split("?")[0] !== "/api/ragebait/h3-transcripts") return next();
    if (request.headers["sec-fetch-site"] === "cross-site") return send(response, 403, { error: "Same-origin requests only." });
    if (request.method !== "POST") return send(response, 405, { error: "Method not allowed." });
    if (!/^application\/json(?:;|$)/i.test(request.headers["content-type"] ?? "")) {
      return send(response, 415, { error: "Request must be JSON." });
    }

    let record;
    try {
      record = parseTranscript(await readBody(request));
    } catch {
      return send(response, 400, { error: "Invalid H3 transcript submission." });
    }
    const key = `${record.participantId}-${record.itemId}`;
    const previous = pending.get(key) ?? Promise.resolve();
    const saving = previous.catch(() => {}).then(() => saveTranscriptFile(directory, record));
    pending.set(key, saving);
    try {
      const status = await saving;
      if (status === 409) return send(response, status, { error: "This session already has a different transcript." });
      return send(response, status, { itemId: record.itemId });
    } catch {
      return send(response, 503, { error: "The transcript could not be saved." });
    } finally {
      if (pending.get(key) === saving) pending.delete(key);
    }
  };
}
