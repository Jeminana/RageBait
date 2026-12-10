import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { languages, conditions } from "../src/opponent.ts";
import { rules } from "../src/game.ts";
import { debateModeIds, debateModeVersion } from "../src/debate-modes.ts";
import { readBody, send } from "./http.mjs";

const allowed = (value, options) => options.includes(value) ? value : null;
const reportId = /^[a-f0-9]{32}$/;

function parseReport(body) {
  const { id, description, context } = body ?? {};
  if (typeof id !== "string" || !reportId.test(id) ||
      typeof description !== "string" || !description.trim() || description.length > 2000 ||
      !context || typeof context !== "object") {
    throw new Error("Invalid submission.");
  }
  const { screen, language, engine, motionId, difficulty, debateMode, round, phase } = context;
  return {
    id, description: description.trim(), reportedAt: new Date().toISOString(),
    context: {
      screen: allowed(screen, ["setup", "debate", "results"]),
      language: allowed(language, languages),
      engine: allowed(engine, ["fixture", ...conditions]),
      motionId: typeof motionId === "string" && /^[a-z0-9-]{1,40}$/.test(motionId) ? motionId : null,
      ...(debateMode === undefined ? { difficulty: allowed(difficulty, ["easy", "medium", "warrior"]) }
        : { debateMode: allowed(debateMode, debateModeIds), debateModeVersion }),
      round: round === "final" || (Number.isInteger(round) && round >= 1 && round <= rules.regularRounds) ? round : null,
      phase: allowed(phase, ["turn", "review", "finished"]),
    },
  };
}

function submissionMiddleware(endpoint, directory) {
  const pending = new Map();
  async function save(report) {
    await mkdir(directory, { recursive: true });
    try {
      await writeFile(join(directory, `${report.id}.json`), `${JSON.stringify(report, null, 2)}\n`, { flag: "wx", mode: 0o600 });
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
  }

  return async (request, response, next) => {
    if (request.url?.split("?")[0] !== endpoint) return next();
    if (request.headers["sec-fetch-site"] === "cross-site") return send(response, 403, { error: "Same-origin requests only." });
    if (request.method !== "POST") return send(response, 405, { error: "Method not allowed." });
    if (!/^application\/json(?:;|$)/i.test(request.headers["content-type"] ?? "")) {
      return send(response, 415, { error: "Request must be JSON." });
    }
    let report;
    try {
      report = parseReport(await readBody(request, 16 * 1024));
    } catch {
      return send(response, 400, { error: "Invalid submission." });
    }
    let saving = pending.get(report.id);
    if (!saving) {
      saving = save(report).finally(() => pending.delete(report.id));
      pending.set(report.id, saving);
    }
    try {
      await saving;
      return send(response, 201, { id: report.id });
    } catch {
      return send(response, 503, { error: "The submission could not be saved." });
    }
  };
}

export function bugReportMiddleware(directory = resolve(".ragebait-runtime", "bug-reports")) {
  return submissionMiddleware("/api/ragebait/bug-reports", directory);
}

export function feedbackMiddleware(directory = resolve(".ragebait-runtime", "feedback")) {
  return submissionMiddleware("/api/ragebait/feedback", directory);
}
