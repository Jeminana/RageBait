import { latestOpponent } from "./contract.ts";
import type { AnalysisInput, Analyzer, Parts, Span } from "./contract.ts";

export const analysisConfig = {
  version: "rules-0.2",
  labelVersion: "study-seed-pilot-1",
  language: "en",
  miningLanguages: ["en", "ko", "ms"],
  relevanceThreshold: 0.25,
  consistencyThreshold: 0.6,
  model: null,
} as const;

const stop = new Set(
  "a an and are as at be because been both but by can could did do does either every for from had has have i if in is it its may might must never no not of on or our should so than that the their them then these they this those to today tomorrow until was we were what when which who will with would you your".split(" "),
);

function supported(input: AnalysisInput) {
  if (input.language !== analysisConfig.language) throw new Error("Rule analyzer supports English.");
}

function tokens(text: string) {
  const words = (text.toLowerCase().match(/[a-z]+/g) ?? []).filter((word) => !stop.has(word));
  return new Set(words.map((word) => word.replace(/(?<=\w{3})s$/, "")));
}

function overlap(first: Set<string>, second: Set<string>) {
  if (!first.size || !second.size) return 0;
  const common = [...first].filter((word) => second.has(word)).length;
  return common / Math.min(first.size, second.size);
}

function span(source: string, start: number, end: number): Span | null {
  const section = source.slice(start, end);
  const text = section.trim();
  if (!text) return null;
  start += section.length - section.trimStart().length;
  return { start, end: start + text.length, text };
}

function clauses(source: string): Span[] {
  const parts: Span[] = [];
  for (const match of source.matchAll(/\S[^\n]*?(?:[.!?]+(?=\s|$)|(?=\r?\n|$))/g)) {
    const part = span(source, match.index, match.index + match[0].length);
    if (part) parts.push(part);
  }
  return parts;
}

const punctuation = /[.!?]+$/;
const linkPattern = /https?:\/\/[^\s<>"]+/gi;
const attribution = /\b(?:according to|(?:the|a) [\w -]{0,40}(?:report|survey|study|census) (?:found|reported|shows?|records?))\b/i;
const hypothetical = /\b(?:if|could|might|would|suppose|imagine)\b/i;
const subjective = /\b(?:should|ought|better|worse|prefer|believe|feel|favorite|unfair|unacceptable)\b/i;
const factual = /\b(?:is|are|was|were|has|have|works?|closes?|opens?|costs?|increased|decreased|reports?|records?|found|shows?)\b/i;
const evidenceNumber = /\b\d+(?:[.,]\d+)?\s*(?:%|percent\b|people\b|hours?\b|minutes?\b|days?\b|dollars?\b)/i;
const fragment = /^(?:yes|no|agreed|okay|fair point|i agree|i disagree|exactly)[.!?]*$/i;

function mine(source: string, language = "en"): Parts["mining"] {
  const sentences = clauses(source).filter(({ text }) => !fragment.test(text));
  const first = sentences[0];
  const evidence: Span[] = [];
  for (const match of source.matchAll(linkPattern)) {
    const link = match[0].replace(/[.,!?;:)\]}]+$/, "");
    const location = span(source, match.index, match.index + link.length);
    if (location) evidence.push(location);
  }
  for (const sentence of sentences) {
    if (attribution.test(sentence.text) && !evidence.some(({ start }) => start >= sentence.start && start < sentence.end)) {
      evidence.push(sentence);
    }
  }
  evidence.sort((first, second) => first.start - second.start);
  if (!first) return { claim: null, reasons: [], evidence };

  const reasons: Span[] = [];
  let claim = span(source, first.start, first.end - (first.text.match(punctuation)?.[0].length ?? 0));
  const connector = (language === "ms"
    ? /[,;]?\s+(?:kerana|sebab|memandangkan)\s+/i
    : /[,;]?\s+(?:because|since|given that)\s+/i).exec(first.text);
  const leadingPremise = /^(?:if|because)\s+[^,]+,\s*/i.exec(first.text);
  const koreanPremise = language === "ko" ? /(?:때문에|으므로|므로|해서|하여),?\s+/.exec(first.text) : null;
  if (koreanPremise) {
    const end = first.start + koreanPremise.index + koreanPremise[0].length;
    const premise = span(source, first.start, end);
    claim = span(source, end, first.end - (first.text.match(punctuation)?.[0].length ?? 0));
    if (premise) reasons.push(premise);
  } else if (connector) {
    claim = span(source, first.start, first.start + connector.index);
    const reason = span(source, first.start + connector.index + connector[0].length,
      first.end - (first.text.match(punctuation)?.[0].length ?? 0));
    if (reason) reasons.push(reason);
  } else if (leadingPremise) {
    const end = first.start + leadingPremise[0].length;
    const premise = span(source, first.start, end - (leadingPremise[0].match(/,\s*$/)?.[0].length ?? 0));
    if (premise) reasons.push(premise);
    claim = span(source, end, first.end - (first.text.match(punctuation)?.[0].length ?? 0));
  }
  reasons.push(...sentences.slice(1));
  return { claim, reasons, evidence };
}

const fallacyPatterns = [
  { label: "false_dilemma", pattern: /\b(?:only two options|either\b.+\bor\b.+\b(?:no|nothing|never)\b)/i },
  { label: "slippery_slope", pattern: /\b(?:if\b.+[,;]|once\b.+[,;]).*\b(?:we|they|it|you)\s+(?:will|would)\s+(?:inevitably|have to)\b.+\b(?:every|all|nothing)\b/i },
  { label: "ad_hominem", pattern: /\b(?:you are|you're|they are|they're)\s+(?:an?\s+)?(?:idiot|fool|moron)\b.+\b(?:wrong|ignore|discard|invalid)\b/i },
] as const;

const negative = /\b(?:not|never|no longer|cannot|can’t|can't|shouldn't|doesn't|don't|won't)\b/i;
const condition = /\b(?:if|except|unless|only when|during|before|after)\b/i;

export const rulesAnalyzer = {
  mining(input) {
    if (!analysisConfig.miningLanguages.some((language) => language === input.language)) supported(input);
    return mine(input.turn.text, input.language);
  },
  fallacy(input) {
    supported(input);
    const opponent = latestOpponent(input);
    for (const sentence of clauses(input.turn.text)) {
      const candidate = fallacyPatterns.find(({ pattern }) => pattern.test(sentence.text));
      if (candidate) return { label: candidate.label, span: sentence };
      const absolute = /\b(?:every|always|never|all|no exceptions)\b/i;
      if (opponent && /\b(?:so (?:you|your position)|you (?:must be saying|want))\b/i.test(sentence.text) &&
          absolute.test(sentence.text) && !absolute.test(opponent.text) &&
          overlap(tokens(sentence.text), tokens(opponent.text)) > 0) {
        return { label: "straw_man", span: sentence };
      }
    }
    return { label: "none", span: null };
  },
  consistency(input) {
    supported(input);
    const claim = mine(input.turn.text).claim;
    const priorTurns = input.history.filter(({ side }) => side === input.turn.side);
    const noMatch = { priorTurnId: null, priorSpan: null, currentSpan: null };
    if (!claim || !priorTurns.length) return { label: claim ? "neutral" : "uncertain", ...noMatch };

    const vocabulary = tokens(claim.text);
    let best: { id: string; span: Span; text: string; score: number } | undefined;
    for (const turn of priorTurns) {
      const previous = mine(turn.text).claim;
      if (!previous) continue;
      const previousWords = tokens(previous.text);
      const shared = [...vocabulary].filter((word) => previousWords.has(word)).length;
      const score = shared / Math.max(vocabulary.size, previousWords.size, 1);
      if (shared >= 2 && score >= analysisConfig.consistencyThreshold && (!best || score >= best.score)) {
        best = { id: turn.id, span: previous, text: turn.text, score };
      }
    }
    if (!best) return { label: "neutral", ...noMatch };
    const differentScope = (condition.test(input.turn.text) || condition.test(best.text)) &&
      input.turn.text.toLowerCase() !== best.text.toLowerCase();
    const label = differentScope ? "uncertain"
      : negative.test(claim.text) !== negative.test(best.span.text) ? "contradiction" : "consistent";
    return { label, priorTurnId: best.id, priorSpan: best.span, currentSpan: claim };
  },
  relevance(input) {
    supported(input);
    const opponent = latestOpponent(input);
    const words = tokens(input.turn.text);
    const motionScore = overlap(words, tokens(input.motion));
    const opposingScore = opponent ? overlap(words, tokens(opponent.text)) : null;
    const score = Math.max(motionScore, opposingScore ?? 0);
    const label = !words.size ? "uncertain" : score >= analysisConfig.relevanceThreshold ? "relevant" : "off_topic";
    return { label, motionScore, opposingScore, opposingTurnId: opponent?.id ?? null };
  },
  claimType(input) {
    supported(input);
    const kinds = new Set<string>();
    const { claim, reasons } = mine(input.turn.text);
    for (const { text } of [...(claim ? [claim] : []), ...reasons]) {
      const conditional = hypothetical.test(text);
      if (conditional) kinds.add("hypothetical");
      if (subjective.test(text)) kinds.add("subjective");
      if (attribution.test(text) || evidenceNumber.test(text) || (!conditional && !subjective.test(text) && factual.test(text))) {
        kinds.add("factual");
      }
    }
    if (kinds.size > 1) return "mixed";
    if (kinds.has("hypothetical")) return "hypothetical";
    if (kinds.has("subjective")) return "subjective";
    return kinds.has("factual") ? "factual" : "uncertain";
  },
} satisfies Analyzer;
