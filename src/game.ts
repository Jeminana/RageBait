import type { Citation } from "./retrieval.ts";
import type { Language } from "./opponent.ts";
import { translate } from "./i18n.ts";
import { confirmedChallengeConfidence, debateModes } from "./debate-modes.ts";
import type { DebateMode } from "./debate-modes.ts";

export const sides = ["agree", "disagree"] as const;
export type Side = typeof sides[number];
export type BySide<T> = Record<Side, T>;
export const opposite = (side: Side): Side => side === "agree" ? "disagree" : "agree";
export const stance: BySide<string> = { agree: "Agree", disagree: "Disagree" };

export const rules = {
  version: "0.1",
  startingHp: 30,
  damagePerPoint: 2,
  fallacyPenalty: 6,
  evidencePenalty: 6,
  regularRounds: 5,
};

export const rubric = ["Logic", "Counterargument", "Relevance", "Consistency", "Support"] as const;
export type Ratings = Record<typeof rubric[number], number>;
export type Difficulty = "easy" | "medium" | "warrior";
export type Feedback = "round" | "match";
export type Round = number | "final";
export const turnMinutesOptions = [1, 3, 5] as const;
export type TurnMinutes = typeof turnMinutesOptions[number];
export const timedTurnLimit = 5000;
export const permissionQuestionLimit = 300;
export const motionTitleLimit = 500;
export type Angle = { keywords: string[]; argument: BySide<string> };
export type Motion = { id: string; category: string; title: string; angles: Angle[] };
export type Settings = { motion: Motion; player: Side; feedback: Feedback; language?: Language; turnMinutes?: TurnMinutes } &
  ({ debateMode: DebateMode; difficulty?: never } | { debateMode?: never; difficulty: Difficulty });
export type SpeechMessage = { text: string; question?: string; source?: "qwen3" | "fixture_fallback"; citations?: Citation[] };
export type Move = ({ kind: "argument"; text: string; citations?: Citation[]; messages?: readonly SpeechMessage[]; passed?: boolean } |
  { kind: "concede" }) & { source?: "qwen3" | "fixture_fallback" };
export type Entry = Move & { side: Side; round: Round };
type Argument = Extract<Entry, { kind: "argument" }>;
export type Exchange = readonly [Argument, Argument];
export type Context = { settings: Settings; round: Round; transcript: readonly Entry[] };
export const debateFallacyTypes = ["straw_man", "slippery_slope", "false_dilemma", "ad_hominem",
  "red_herring", "shifting_goalposts", "hasty_generalization", "other"] as const;
export type Fallacy = { label: string; quote: string; type?: typeof debateFallacyTypes[number]; explanation?: string; confidence?: number };
export type Challenge = Fallacy & {
  type: NonNullable<Fallacy["type"]>; explanation: string; confidence: number;
  challenger: number; target: number; challengeQuote: string; valid: boolean;
};
export type Evidence = { status: "supported" | "unsupported" | "contradicted"; quote: string; explanation: string; sourceId?: string; sourceQuote?: string };
export type Review = { ratings: Ratings; reason: string; fallacy?: Fallacy; evidence?: Evidence };
export type Judgment = { reviews: BySide<Review>; comment: string; challenges?: Challenge[]; source?: "qwen3" | "fixture_fallback" };
export type Decision = { winner: Side; explanation: string; source?: "qwen3" | "fixture_fallback" };
export type MotionSynthesis = { takeaway: string; nextQuestion: string };

export interface Services {
  opponent: (context: Context, signal?: AbortSignal) => Move | Promise<Move>;
  judge: (context: Context, exchange: Exchange) => Judgment | Promise<Judgment>;
  breakTie: (context: Context, exchange: Exchange) => Decision | Promise<Decision>;
  synthesizeMotion?: (context: Context) => Promise<MotionSynthesis | null>;
}

export type Damage = { score: number; fallacy: number; evidence?: number; before: number; after: number };
type FallacyPenalty = { target: number; type: Fallacy["type"]; start: number; end: number };
export type RoundResult = Judgment & {
  round: Round;
  scores: BySide<number>;
  damage: BySide<Damage>;
  penalizedFallacies?: FallacyPenalty[];
  decision?: Decision;
};
type CompetitiveOutcome = Decision & { method: "hp" | "points" | "concession" | "final" };
type Outcome = CompetitiveOutcome | { method: "synthesis"; synthesis: MotionSynthesis | null; explanation?: string };
export type Match = Context & {
  hp: BySide<number>;
  results: readonly RoundResult[];
} & (
  | { phase: "turn"; turn: Side }
  | { phase: "review"; next: Round | CompetitiveOutcome }
  | { phase: "finished"; outcome: Outcome }
);

export function liveComment(result: RoundResult, feedback: Feedback) {
  return feedback === "round" ? result.comment : undefined;
}

export function isReasonedChallenge(challenge: Challenge) {
  const canonical = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const allegation = canonical(challenge.challengeQuote);
  const name = canonical(challenge.label);
  const type = canonical(challenge.type);
  // Require some reasoning beyond a short accusation or the reported fallacy name.
  const remainder = allegation.replace(name, "").replace(type, "")
    .replace(/\b(?:that|this|it|is|s|a|an|the|you|your|are|used|using|committed|fallacy|argument|hujah|itu|ini|ialah|adalah|falasi|awak|anda)\b/gu, "").trim();
  return challenge.valid && challenge.confidence >= confirmedChallengeConfidence && challenge.confidence <= 1 &&
    (remainder.split(/\s+/u).filter(Boolean).length >= 3 || /\p{Script=Hangul}{8,}/u.test(remainder.replace(/\s+/gu, "")));
}

function finish(match: Match, outcome: Outcome): Match {
  return { settings: match.settings, round: match.round, transcript: match.transcript,
    hp: match.hp, results: match.results, phase: "finished", outcome };
}

async function finishScholarDiscussion(match: Match, services: Services, explanation?: string): Promise<Match> {
  const hasArguments = match.transcript.some((entry) => entry.kind === "argument" && !entry.passed);
  const synthesis = hasArguments ? await services.synthesizeMotion?.(match) : null;
  return finish(match, { method: "synthesis", synthesis: synthesis ?? null, explanation });
}

function reviewOrFinishScholar(match: Match, services: Services): Match | Promise<Match> {
  return match.round === "final" || match.round === rules.regularRounds
    ? finishScholarDiscussion(match, services)
    : { ...match, phase: "review", next: match.round + 1 };
}

function beginRound(match: Match, round: Round): Match {
  return { settings: match.settings, transcript: match.transcript, hp: match.hp,
    results: match.results, round, phase: "turn", turn: "agree" };
}

async function scoreTimedRound(match: Match, result: RoundResult, exchange: Exchange, services: Services): Promise<Match> {
  const results = [...match.results, result];
  if (match.round !== rules.regularRounds) {
    return { ...match, results, phase: "review", next: Number(match.round) + 1 };
  }
  const totals = { agree: 0, disagree: 0 };
  for (const round of results) {
    for (const side of sides) totals[side] += round.scores[side];
  }
  const language = match.settings.language ?? "en";
  if (totals.agree === totals.disagree) {
    const decision = await services.breakTie(match, exchange);
    const explanation = `${translate(language, "Both sides scored {points} points.", { points: totals.agree })} ${decision.explanation}`;
    return finish({ ...match, results: [...match.results, { ...result, decision }] }, { ...decision, explanation, method: "points" });
  }
  const winner: Side = totals.agree > totals.disagree ? "agree" : "disagree";
  const explanation = translate(language, "{side} won {winner}–{other} on total points.", {
    side: translate(language, winner === "agree" ? "Agree" : "Disagree"), winner: totals[winner], other: totals[opposite(winner)],
  });
  return finish({ ...match, results }, { winner, method: "points", explanation });
}

async function acceptMove(match: Match, move: Move, services: Services): Promise<Match> {
  if (match.phase !== "turn") return match;
  const side = match.turn;
  const text = move.kind === "argument" ? move.text.trim() : "";
  if (move.kind === "argument" && !text) return match;
  const entry: Entry = move.kind === "concede"
    ? { ...move, side, round: match.round }
    : { ...move, text, side, round: match.round };
  const updated = { ...match, transcript: [...match.transcript, entry] };

  if (entry.kind === "concede") {
    const message = side === match.settings.player ? "You conceded the whole debate." : "The opponent conceded the whole debate.";
    const language = match.settings.language ?? "en";
    if (match.settings.debateMode === "scholar") {
      return finishScholarDiscussion(updated, services, translate(language,
        side === match.settings.player ? "You ended the discussion early." : "The opponent ended the discussion early."));
    }
    return finish(updated, {
      winner: opposite(side), method: "concession", explanation: translate(language, message),
    });
  }
  if (side === "agree") return { ...updated, turn: "disagree" };
  const opening = match.transcript.at(-1);
  if (opening?.kind !== "argument" || opening.side !== "agree" || opening.round !== match.round) {
    throw new Error("The response requires an opening argument.");
  }

  const exchange = [opening, entry] as const;
  const { reviews, comment, source, challenges = [] } = await services.judge(updated, exchange);
  const mode = match.settings.debateMode && debateModes[match.settings.debateMode];
  const first = updated.transcript.length - 2;
  const checkedChallenges = mode ? challenges.filter((challenge) => {
    const target = updated.transcript[challenge.target];
    const challenger = updated.transcript[challenge.challenger];
    return Number.isInteger(challenge.target) && Number.isInteger(challenge.challenger) &&
      challenge.target >= 0 && challenge.target < challenge.challenger && challenge.challenger >= first &&
      target?.kind === "argument" && challenger?.kind === "argument" && challenger.side !== target.side &&
      debateFallacyTypes.includes(challenge.type) && challenge.quote.trim().length > 0 &&
      target.text.includes(challenge.quote) && challenge.challengeQuote.trim().length > 0 &&
      challenger.text.includes(challenge.challengeQuote);
  }) : [];
  const resultFor = (argument: Argument): Review => {
    if (argument.passed) return {
      ratings: { Logic: 0, Counterargument: 0, Relevance: 0, Consistency: 0, Support: 0 },
      reason: argument.text,
    };
    const { ratings, reason, fallacy, evidence } = reviews[argument.side];
    const detected = fallacy?.label.trim() && fallacy.quote.trim() && argument.text.includes(fallacy.quote) &&
      (!mode || (fallacy.type && debateFallacyTypes.includes(fallacy.type) &&
        (fallacy.confidence ?? 0) >= confirmedChallengeConfidence && (fallacy.confidence ?? 0) <= 1)) ? fallacy : undefined;
    const calledOut = checkedChallenges.find((challenge) =>
      challenge.target === first + sides.indexOf(argument.side) && isReasonedChallenge(challenge));
    const confirmed = detected ?? calledOut;
    const checkedEvidence = mode && evidence?.quote.trim() && argument.text.includes(evidence.quote) &&
      (evidence.status !== "contradicted" || (evidence.sourceId?.startsWith("kb-") && evidence.sourceQuote?.trim())) ? evidence : undefined;
    const scored = { ...ratings };
    if (mode && confirmed) {
      scored.Logic = Math.min(scored.Logic, confirmed.type === "ad_hominem" ? 2 : 3);
      if (confirmed.type === "ad_hominem") scored.Counterargument = Math.min(scored.Counterargument, 2);
    }
    if (checkedEvidence?.status === "unsupported" || checkedEvidence?.status === "contradicted") {
      scored.Support = Math.min(scored.Support, checkedEvidence.status === "contradicted" ? 1 : 3);
    }
    return { ratings: scored, reason, ...(confirmed && { fallacy: confirmed }), ...(checkedEvidence && { evidence: checkedEvidence }) };
  };
  const verified = { agree: resultFor(opening), disagree: resultFor(entry) };
  const total = (review: Review) => rubric.reduce((sum, criterion) => sum + review.ratings[criterion], 0);
  const scores = { agree: total(verified.agree), disagree: total(verified.disagree) };
  const roundResult = { round: match.round, reviews: verified, comment, scores,
    ...(mode && { challenges: checkedChallenges }), ...(source && { source }) };
  if (match.settings.turnMinutes && match.round !== "final") {
    const noDamage: Damage = { score: 0, fallacy: 0, before: 0, after: 0 };
    const result = { ...roundResult, damage: { agree: noDamage, disagree: noDamage } };
    if (match.settings.debateMode === "scholar") {
      return reviewOrFinishScholar({ ...updated, results: [...match.results, result] }, services);
    }
    return scoreTimedRound(updated, result, exchange, services);
  }
  const previousPenalties = match.results.flatMap((result) => result.penalizedFallacies ?? []);
  const penalties: FallacyPenalty[] = [];
  const addPenalty = (target: number, fallacy: Fallacy) => {
    const argument = updated.transcript[target];
    if (argument?.kind !== "argument") return;
    const start = argument.text.indexOf(fallacy.quote);
    const end = start + fallacy.quote.length;
    const duplicate = [...previousPenalties, ...penalties].some((prior) =>
      prior.target === target && (prior.type === fallacy.type || (start < prior.end && prior.start < end)));
    if (!duplicate) penalties.push({ target, type: fallacy.type, start, end });
  };
  if (mode && match.round !== "final") {
    for (const challenge of checkedChallenges) {
      if (isReasonedChallenge(challenge)) addPenalty(challenge.target, challenge);
    }
    if (mode.fallacyPenalty === "automatic") {
      for (const [index, side] of sides.entries()) {
        const fallacy = verified[side].fallacy;
        if (fallacy) addPenalty(first + index, fallacy);
      }
    }
  }
  const damageFor = (speaker: Side): Damage => {
    const regular = match.round !== "final";
    const score = regular ? Math.max(0, scores[opposite(speaker)] - scores[speaker]) * rules.damagePerPoint : 0;
    const fallacy = rules.fallacyPenalty * (mode
      ? penalties.filter(({ target }) => updated.transcript[target].side === speaker).length
      : Number(regular && !!verified[speaker].fallacy));
    const evidenceStatus = verified[speaker].evidence?.status;
    const evidence = mode && regular ? ({
      contradicted: rules.evidencePenalty, unsupported: mode.unsupportedEvidenceDamage, supported: 0,
    })[evidenceStatus ?? "supported"] : 0;
    const before = match.hp[speaker];
    return { score, fallacy, ...(mode && { evidence }), before, after: Math.max(0, before - score - fallacy - evidence) };
  };
  const damage = { agree: damageFor("agree"), disagree: damageFor("disagree") };
  const hp = { agree: damage.agree.after, disagree: damage.disagree.after };
  const result: RoundResult = { ...roundResult, damage, ...(mode && { penalizedFallacies: penalties }) };
  if (match.settings.debateMode === "scholar") {
    return reviewOrFinishScholar({ ...updated, hp, results: [...match.results, result] }, services);
  }
  const tie = scores.agree === scores.disagree;

  if (match.round === "final") {
    const winner: Side = scores.agree > scores.disagree ? "agree" : "disagree";
    const decision = tie ? await services.breakTie(updated, exchange) : {
      winner, explanation: `${translate(match.settings.language ?? "en", "{side} scored higher in the final exchange.", {
        side: translate(match.settings.language ?? "en", winner === "agree" ? "Agree" : "Disagree"),
      })} ${verified[winner].reason}`,
    };
    return finish({ ...updated, hp, results: [...match.results, { ...result, decision }] },
      { ...decision, method: "final" });
  }

  let next: Round | CompetitiveOutcome = match.round + 1;
  if (hp.agree === 0 || hp.disagree === 0 || (match.round === rules.regularRounds && hp.agree === hp.disagree)) {
    next = "final";
  } else if (match.round === rules.regularRounds) {
    const winner = hp.agree > hp.disagree ? "agree" : "disagree";
    const language = match.settings.language ?? "en";
    next = { winner, method: "hp", explanation: translate(language, "{side} finished Round {n} with more HP.", {
      side: translate(language, winner === "agree" ? "Agree" : "Disagree"), n: match.round,
    }) };
  }
  return {
    settings: match.settings, round: match.round, transcript: updated.transcript,
    results: [...match.results, result], hp, phase: "review", next,
  };
}

async function playOpponent(match: Match, services: Services): Promise<Match> {
  if (match.phase !== "turn" || match.turn === match.settings.player) return match;
  return acceptMove(match, await services.opponent(match), services);
}

export function createMatch(settings: Settings, services: Services): Promise<Match> {
  const hp = settings.turnMinutes ? 0 : rules.startingHp;
  const match = {
    settings, round: 1, hp: { agree: hp, disagree: hp },
    transcript: [], results: [], phase: "turn", turn: "agree",
  } as const;
  return settings.turnMinutes ? Promise.resolve(match) : playOpponent(match, services);
}

export function completeTimedTurn(match: Match, move: Move, services: Services): Promise<Match> {
  if (!match.settings.turnMinutes || match.phase !== "turn") return Promise.resolve(match);
  return acceptMove(match, move, services);
}

export async function playMove(match: Match, move: Move, services: Services): Promise<Match> {
  if (match.settings.turnMinutes || match.phase !== "turn" || match.turn !== match.settings.player) return match;
  if (move.kind === "argument") {
    const text = move.text.trim();
    if (!text) return match;
    const concessions = {
      en: /^i concede (?:the|this) (?:whole |entire )?(?:debate|match)[.!]?$/i,
      ko: /^(?:이 )?(?:토론|경기) 전체를 양보합니다[.!]?$/,
      ms: /^saya mengalah dalam (?:seluruh )?(?:debat|perlawanan)(?: ini)?[.!]?$/i,
    };
    if (concessions[match.settings.language ?? "en"].test(text)) {
      return acceptMove(match, { kind: "concede" }, services);
    }
  }
  return playOpponent(await acceptMove(match, move, services), services);
}

export async function continueMatch(match: Match, services: Services): Promise<Match> {
  if (match.phase !== "review") return match;
  if (typeof match.next === "object") return finish(match, match.next);
  const next = beginRound(match, match.next);
  return match.settings.turnMinutes ? next : playOpponent(next, services);
}

