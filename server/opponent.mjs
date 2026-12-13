import { createLlamaClient, createOllamaClient } from "../src/analysis/ollama-client.ts";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { modelFallback } from "../src/analysis/ollama.ts";
import { analyzeArgument } from "../src/analysis/pipeline.ts";
import { conditions, createOpponent, readOpponentContext } from "../src/opponent.ts";
import { createModelJudge, readExchange } from "../src/model-judge.ts";
import { modelPermissionAnswer, validPermissionQuestion } from "../src/permission.ts";
import { rules, timedTurnLimit } from "../src/game.ts";
import { readBody, send } from "./http.mjs";

export function localOpponent(environment = process.env, request = fetch) {
  const model = (environment.RAGEBAIT_MODEL ?? environment.RAGEBAIT_OLLAMA_MODEL)?.trim();
  if (!model) return null;
  const origin = environment.RAGEBAIT_OLLAMA_URL;
  const llamaKeyPath = resolve(".ragebait-runtime", "llama-api-key");
  const key = environment.RAGEBAIT_LLAMA_URL === "http://127.0.0.1:11435" && existsSync(llamaKeyPath)
    ? readFileSync(llamaKeyPath, "utf8").trim() : undefined;
  const chat = environment.RAGEBAIT_LLAMA_URL
    ? createLlamaClient(model, environment.RAGEBAIT_LLAMA_URL, request, key)
    : createOllamaClient(model, origin, request);
  const analyzeWith = (fallback) => (input) => analyzeArgument(input, {
    fallback: (context, requested) => requested.includes("mining") ? fallback(context, ["mining"]) : Promise.resolve(null),
  });
  const fallback = modelFallback(chat);
  const analyze = analyzeWith(fallback);
  const generate = createOpponent({ chat, model, analyze });
  return {
    model,
    fallback,
    ...createModelJudge(chat),
    generate(context, condition, signal) {
      if (!signal) return generate(context, condition);
      const scopedChat = (messages, settings) => {
        signal.throwIfAborted();
        return chat(messages, { ...settings, signal });
      };
      return createOpponent({ chat: scopedChat, model, analyze: analyzeWith(modelFallback(scopedChat)) })(context, condition);
    },
    answerPermission: (context, question, speech) => modelPermissionAnswer(chat, context, context.language, question, speech),
    async compare(context, comparison) {
      let analysis;
      const generate = createOpponent({ chat, model, analyze: (input) => analysis ??= analyze(input) });
      const arms = comparison === "rag"
        ? [{ condition: "hybrid", retrieval: false }, { condition: "hybrid", retrieval: true }]
        : conditions.map((condition) => ({ condition, retrieval: !!context.retrieval }));
      const results = [];
      for (const { condition, retrieval } of arms) {
        const override = comparison === "rag" ? retrieval : undefined;
        results.push({ retrieval, ...await generate({ ...context, retrieval }, condition, override) });
      }
      return results;
    },
  };
}

export function opponentMiddleware(opponent = localOpponent()) {
  return async (request, response, next) => {
    const path = request.url?.split("?")[0];
    if (!["/api/ragebait/model", "/api/ragebait/opponent", "/api/ragebait/judge", "/api/ragebait/permission"].includes(path)) return next();
    if (request.headers["sec-fetch-site"] === "cross-site") return send(response, 403, { error: "Same-origin requests only." });
    if (path === "/api/ragebait/model" && request.method === "GET") {
      return send(response, 200, { model: opponent?.model ?? null });
    }
    if (path === "/api/ragebait/model" || request.method !== "POST") return send(response, 405, { error: "Method not allowed." });
    if (!opponent) return send(response, 503, { error: "Local model is not configured." });
    if (!/^application\/json(?:;|$)/i.test(request.headers["content-type"] ?? "")) {
      return send(response, 415, { error: "Request must be JSON." });
    }
    let body, context;
    try {
      body = await readBody(request);
      if (path === "/api/ragebait/opponent" && !conditions.includes(body?.condition)) throw new Error("Invalid generation condition.");
      if (path === "/api/ragebait/judge" && !["round", "tiebreak", "synthesis"].includes(body?.action)) throw new Error("Invalid judge action.");
      context = readOpponentContext(body);
      if (path === "/api/ragebait/permission" && (!context.settings.turnMinutes || !validPermissionQuestion(body.question) ||
          typeof body.speech !== "string" || !body.speech.trim() || body.speech.length > timedTurnLimit)) {
        throw new Error("Invalid point of information.");
      }
      if (path === "/api/ragebait/judge") {
        if (body.action === "synthesis") {
          if (context.settings.debateMode !== "scholar") throw new Error("Synthesis is for Scholar discussions.");
        } else {
          readExchange(context);
          const lastRound = context.settings.turnMinutes ? rules.regularRounds : "final";
          if (body.action === "tiebreak" && (context.round !== lastRound || context.settings.debateMode === "scholar")) {
            throw new Error("Invalid tiebreaker round.");
          }
        }
      }
    } catch {
      return send(response, 400, { error: "Invalid opponent request." });
    }
    try {
      if (path === "/api/ragebait/opponent") {
        const controller = new AbortController();
        response.once("close", () => controller.abort());
        const value = await opponent.generate(context, body.condition, controller.signal);
        if (!controller.signal.aborted) return send(response, 200, value);
        return;
      }
      if (path === "/api/ragebait/permission") return send(response, 200, await opponent.answerPermission(context, body.question.trim(), body.speech));
      const value = body.action === "synthesis" ? await opponent.synthesizeMotion(context)
        : body.action === "tiebreak" ? await opponent.breakTie(context) : await opponent.judge(context);
      send(response, value ? 200 : 502, value ?? { error: "The local judge did not return a valid decision." });
    } catch {
      if (!response.destroyed) send(response, 503, { error: "Local model call failed." });
    }
  };
}
