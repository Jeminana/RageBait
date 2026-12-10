import type { Side } from "../game.ts";

export type Turn = { id: string; side: Side; text: string };
export type AnalysisInput = { language: string; motion: string; turn: Turn; history: readonly Turn[] };
export type Span = { start: number; end: number; text: string };

export const fallacyLabels = ["none", "straw_man", "slippery_slope", "false_dilemma", "ad_hominem", "uncertain"] as const;
export const consistencyLabels = ["consistent", "contradiction", "neutral", "uncertain"] as const;
export const relevanceLabels = ["relevant", "off_topic", "uncertain"] as const;
export const claimTypes = ["factual", "subjective", "hypothetical", "mixed", "uncertain"] as const;

export type Parts = {
  mining: { claim: Span | null; reasons: Span[]; evidence: Span[] };
  fallacy: { label: typeof fallacyLabels[number]; span: Span | null };
  consistency: {
    label: typeof consistencyLabels[number];
    priorTurnId: string | null;
    priorSpan: Span | null;
    currentSpan: Span | null;
  };
  relevance: {
    label: typeof relevanceLabels[number];
    motionScore: number;
    opposingScore: number | null;
    opposingTurnId: string | null;
  };
  claimType: typeof claimTypes[number];
};

export const modules = ["mining", "fallacy", "consistency", "relevance", "claimType"] as const;
export type Module = typeof modules[number];
export type Analyzer = {
  [K in Module]: (input: AnalysisInput) => Parts[K] | Promise<Parts[K]>;
};
export type Fallback = (input: AnalysisInput, requested: readonly Module[]) => Promise<unknown>;

export function latestOpponent(input: AnalysisInput) {
  return [...input.history].reverse().find(({ side }) => side !== input.turn.side);
}

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validSpan(value: unknown, source: string): value is Span {
  return object(value) && typeof value.start === "number" && typeof value.end === "number" &&
    Number.isInteger(value.start) && Number.isInteger(value.end) &&
    value.start >= 0 && value.end <= source.length && value.start < value.end &&
    typeof value.text === "string" && !!value.text.trim() && source.slice(value.start, value.end) === value.text;
}

const optionalSpan = (value: unknown, source: string) => value === null || validSpan(value, source);
const spanList = (value: unknown, source: string) => Array.isArray(value) && value.every((span) => validSpan(span, source));
const withinUnit = (value: unknown) => typeof value === "number" && value >= 0 && value <= 1;
const inSet = (labels: readonly string[], value: unknown) => typeof value === "string" && labels.includes(value);

export function validPart<K extends Module>(module: K, value: unknown, input: AnalysisInput): value is Parts[K] {
  if (module === "claimType") return inSet(claimTypes, value);
  if (!object(value)) return false;
  const text = input.turn.text;
  switch (module) {
    case "mining":
      return optionalSpan(value.claim, text) && spanList(value.reasons, text) && spanList(value.evidence, text);
    case "fallacy":
      return inSet(fallacyLabels, value.label) &&
        (value.label === "none" || value.label === "uncertain"
          ? value.span === null : validSpan(value.span, text));
    case "consistency": {
      const prior = input.history.find(({ id, side }) => id === value.priorTurnId && side === input.turn.side);
      if (!inSet(consistencyLabels, value.label)) return false;
      if (!prior) {
        return value.priorTurnId === null && value.priorSpan === null && value.currentSpan === null &&
          (value.label === "neutral" || value.label === "uncertain");
      }
      return validSpan(value.priorSpan, prior.text) && validSpan(value.currentSpan, text);
    }
    case "relevance": {
      const opponent = latestOpponent(input);
      return inSet(relevanceLabels, value.label) && withinUnit(value.motionScore) &&
        (opponent
          ? value.opposingTurnId === opponent.id && withinUnit(value.opposingScore)
          : value.opposingTurnId === null && value.opposingScore === null);
    }
  }
  return false;
}

export function readInput(value: unknown): AnalysisInput {
  const nonempty = (text: unknown) => typeof text === "string" && !!text.trim();
  const turn = (entry: unknown): entry is Turn => object(entry) && nonempty(entry.id) &&
    (entry.side === "agree" || entry.side === "disagree") && nonempty(entry.text);
  if (!object(value) || typeof value.language !== "string" || !nonempty(value.language) ||
      typeof value.motion !== "string" || !nonempty(value.motion) || !turn(value.turn) ||
      !Array.isArray(value.history) || !value.history.every(turn)) {
    throw new Error("Expected language, motion, turn, and a history of turns with IDs, sides, and text.");
  }
  const ids = new Set([value.turn.id, ...value.history.map(({ id }) => id)]);
  if (ids.size !== value.history.length + 1) throw new Error("Turn IDs must be unique.");
  const clean = ({ id, side, text }: Turn) => ({ id, side, text });
  return { language: value.language, motion: value.motion, turn: clean(value.turn), history: value.history.map(clean) };
}
