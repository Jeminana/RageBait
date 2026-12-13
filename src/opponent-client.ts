import { fixtures } from "./fixtures.ts";
import type { Context, Services, SpeechMessage } from "./game.ts";
import { scriptedPermissionAnswer } from "./permission.ts";
import { readDecision, readJudgment, readMotionSynthesis } from "./model-judge.ts";
import type { Condition, Generation, Intensity, Language } from "./opponent.ts";

export type OpponentMode = "fixture" | Condition;
export type OpponentOptions = { mode: OpponentMode; language: Language; intensity: Intensity; retrieval: boolean };

export const defaultOpponent: OpponentOptions = { mode: "fixture", language: "en", intensity: "casual", retrieval: false };

export function matchServices(options: OpponentOptions, request = fetch) {
  async function post(path: "opponent" | "judge" | "permission", context: Context, extra?: object, signal?: AbortSignal) {
    try {
      const response = await request(`/api/ragebait/${path}`, {
        method: "POST",
        signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ...extra, condition: options.mode, intensity: options.intensity, language: options.language, retrieval: options.retrieval,
          motion: context.settings.motion.title, motionId: context.settings.motion.id, player: context.settings.player,
          debateMode: context.settings.debateMode, difficulty: context.settings.difficulty, round: context.round,
          turnMinutes: context.settings.turnMinutes,
          transcript: context.transcript.map(({ kind, round, side, ...move }) => ({ kind, round, side,
            ...("text" in move && { text: move.text, citations: move.citations, passed: move.passed }) })),
        }),
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }
  const services: Services = options.mode === "fixture" ? fixtures : {
    async opponent(context, signal) {
      const timeout = AbortSignal.timeout(75_000);
      const report: Generation | null = await post("opponent", context, undefined, signal ? AbortSignal.any([signal, timeout]) : timeout);
      signal?.throwIfAborted();
      if (report?.move && (report.move.kind === "concede" ||
          (report.move.kind === "argument" && typeof report.move.text === "string" && report.move.text.trim() && !report.move.passed))) {
        return { ...report.move, source: "qwen3" };
      }
      if (context.settings.motion.id === "custom") throw new Error("No valid reply for the custom motion.");
      return { ...await fixtures.opponent(context), source: "fixture_fallback" };
    },
    async judge(context, exchange) {
      const judgment = readJudgment(await post("judge", context, { action: "round" }), exchange, context.settings.debateMode ? context.transcript : undefined);
      if (judgment) return judgment;
      if (context.settings.motion.id === "custom") throw new Error("No valid score for the custom motion.");
      return { ...await fixtures.judge(context, exchange), source: "fixture_fallback" };
    },
    async breakTie(context, exchange) {
      const decision = readDecision(await post("judge", context, { action: "tiebreak" }));
      if (decision) return decision;
      if (context.settings.motion.id === "custom") throw new Error("No valid tiebreak for the custom motion.");
      return { ...await fixtures.breakTie(context, exchange), source: "fixture_fallback" };
    },
    async synthesizeMotion(context) {
      const transcript = context.transcript.filter((entry) => entry.kind === "argument" && !entry.passed);
      return readMotionSynthesis(await post("judge", { ...context, transcript }, { action: "synthesis" }, AbortSignal.timeout(45_000)));
    },
  };
  return { ...services,
    async answerPermission(context: Context, question: string, speech: string): Promise<SpeechMessage | null> {
      if (options.mode === "fixture") return scriptedPermissionAnswer(context, question, speech);
      const reply = await post("permission", context, { question, speech });
      if (typeof reply?.answer === "string" && reply.answer.trim()) return { text: reply.answer, source: "qwen3" };
      if (reply?.answer === null) return null;
      const fallback = scriptedPermissionAnswer(context, question, speech);
      return fallback && { ...fallback, source: "fixture_fallback" };
    },
  };
}
