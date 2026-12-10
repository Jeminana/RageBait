import { modules, readInput, validPart } from "./contract.ts";
import type { AnalysisInput, Analyzer, Fallback, Module, Parts } from "./contract.ts";
import { rulesAnalyzer, analysisConfig } from "./rules.ts";

type Result<K extends Module> = {
  source: "specialized" | "llm_fallback" | "unavailable";
  value: Parts[K] | null;
};
export type Analysis = { [K in Module]: Result<K> };
type PrimaryResult = { state: "ok"; value: unknown } | { state: "unavailable" | "invalid_output" };
export type FallbackEvent = {
  turnId: string;
  language: string;
  module: Module;
  reason: "unavailable" | "invalid_output";
  outcome: "used" | "not_configured" | "failed" | "invalid_output";
  condition: "structured";
};

export async function analyzeArgument(value: AnalysisInput, options: {
  analyzer?: Partial<Analyzer>;
  fallback?: Fallback;
  log?: (event: FallbackEvent) => void;
} = {}) {
  const input = readInput(value);
  const { analyzer = rulesAnalyzer, fallback, log } = options;
  const primary = await Promise.all(modules.map(async (module): Promise<PrimaryResult> => {
    try {
      const handler = analyzer[module];
      if (!handler) return { state: "unavailable" };
      const value = await handler(input);
      return validPart(module, value, input) ? { state: "ok", value } : { state: "invalid_output" };
    } catch {
      return { state: "unavailable" };
    }
  }));

  const requested = modules.filter((_, index) => primary[index].state !== "ok");
  let fallbackOutput: Record<string, unknown> | undefined;
  let fallbackFailed = false;
  if (requested.length && fallback) {
    try {
      const output = await fallback(input, requested);
      if (output !== null && typeof output === "object" && !Array.isArray(output)) {
        fallbackOutput = output as Record<string, unknown>;
      }
    } catch {
      fallbackFailed = true;
    }
  }

  const events: FallbackEvent[] = [];
  const part = <K extends Module>(module: K): Result<K> => {
    const original = primary[modules.indexOf(module)];
    if (original.state === "ok") return { source: "specialized", value: original.value as Parts[K] };
    const replacement = fallbackOutput?.[module];
    const valid = validPart(module, replacement, input);
    const event: FallbackEvent = {
      turnId: input.turn.id, language: input.language, module, reason: original.state,
      outcome: valid ? "used" : !fallback ? "not_configured" : fallbackFailed ? "failed" : "invalid_output",
      condition: "structured",
    };
    events.push(event);
    log?.(event);
    return valid ? { source: "llm_fallback", value: replacement } : { source: "unavailable", value: null };
  };

  const analysis: Analysis = {
    mining: part("mining"), fallacy: part("fallacy"), consistency: part("consistency"),
    relevance: part("relevance"), claimType: part("claimType"),
  };
  return { version: analysisConfig.version, condition: "structured" as const, analysis, fallbackEvents: events };
}
