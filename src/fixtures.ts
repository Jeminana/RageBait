import { opposite } from "./game.ts";
import type { Challenge, Context, Entry, Evidence, Exchange, Fallacy, Motion, Ratings, Review, Services, Side } from "./game.ts";
import { translate } from "./i18n.ts";
import type { Language } from "./opponent.ts";
import { opponentSentences, repeatsOpponentSentence } from "./opponent-dialogue.ts";
import { keyboardWarriorMalay, turnLanguage } from "./turn-language.ts";
import { keyboardWarriorMalayArguments } from "./localized-motions.ts";
import { debateModes } from "./debate-modes.ts";
import { rulesAnalyzer } from "./analysis/rules.ts";
import { setupSources } from "./retrieval.ts";

const fallacyQuote = "If we accept that point, we have to accept every extreme version of the policy.";
const pressureQuote = "So your position must be that there should be no exceptions under any circumstances.";
const pressureVariants = [
  pressureQuote,
  "You're asking everyone to follow the rule even when it clearly doesn't fit.",
  "The way you put it, anyone who needs an exception should simply go without one.",
] as const;
const fixtureFallacies = [
  { label: "Slippery slope", type: "slippery_slope", quote: fallacyQuote },
  ...pressureVariants.map((quote) => ({ label: "Straw man" as const, type: "straw_man" as const, quote })),
] as const;
const leapExplanation = "The conclusion goes beyond what the preceding argument establishes.";
const challengeLeap = "Allowing one case does not mean every extreme version follows.";
const challengeStraw = "You added a no-exceptions rule that my argument never required.";
const warriorMalayQuestions = [
  "Kalau cara kau tak menjadi, macam mana nak betulkan keadaan?",
  "Bahagian mana yang kau sanggup ubah kalau cadangan ni susah nak buat?",
  "Kalau ada tempat yang memang tak boleh ikut cara kau, apa pilihan yang tinggal?",
];

function fixtureVoice(context: Context, side: Side, text: string) {
  const { settings } = context;
  return settings.debateMode === "keyboard_warrior" && settings.language === "ms" && side !== settings.player
    ? keyboardWarriorMalay(text) : text;
}

function fixtureEvidence(argument: Argument, context: Context): Evidence | undefined {
  const language = context.settings.language ?? "en";
  const source = setupSources(context.settings.motion.id)[0];
  const citation = argument.citations?.find((item) => item.source.id === source?.id && source.excerpt.includes(item.quote));
  if (citation) return { status: "supported", quote: citation.claim, sourceId: citation.source.id, sourceQuote: citation.quote,
    explanation: translate(language, "The curated source supports the cited claim.") };
  if (language !== "en") return;
  const clauses = argument.text.match(/[^.!?]+[.!?]?/gu)?.map((text) => text.trim()) ?? [];
  for (const quote of clauses) {
    const count = quote.match(/^the (?:2022 )?uk pilot (?:covered|included|involved) (?:only )?(\d+) companies[.!]?$/iu);
    if (source?.id === "kb-uk-workweek" && count) {
      const status = Number(count[1]) === 61 ? "supported" : "contradicted";
      return { status, quote, sourceId: source.id, sourceQuote: source.excerpt,
        explanation: translate(language, "The curated source reports 61 participating companies.") };
    }
    if (/^(?:according to|research shows|studies show)|\b\d+(?:\.\d+)?\s*(?:%|percent\b)/iu.test(quote)) {
      return { status: "unsupported", quote, explanation: translate(language, "The available sources do not verify this factual claim.") };
    }
  }
}

function detectFixtureFallacy(argument: Argument, context: Context): Fallacy | undefined {
  const language = context.settings.language ?? "en";
  const text = argument.text.replace(/“[^”]*”/g, "");
  const found = fixtureFallacies.map(({ label, quote, type }) => ({
    label: translate(language, label), quote: fixtureVoice(context, argument.side, translate(language, quote)), type,
  })).find(({ quote }) => text.includes(quote));
  const explanation = translate(language, leapExplanation);
  if (found) return context.settings.debateMode ? { ...found, explanation, confidence: 1 } : { label: found.label, quote: found.quote };
  if (!context.settings.debateMode || turnLanguage(text, language) !== "en") return;
  const index = context.transcript.indexOf(argument);
  const history = context.transcript.slice(0, index).flatMap((entry, i) =>
    entry.kind === "argument" ? [{ id: String(i), side: entry.side, text: entry.text }] : []);
  const detected = rulesAnalyzer.fallacy({ language: "en", motion: context.settings.motion.title,
    turn: { id: String(index), side: argument.side, text }, history });
  if (detected.label === "ad_hominem" && detected.span) return {
    type: detected.label, label: translate(language, "Personal attack"), quote: detected.span.text, explanation, confidence: 0.8,
  };
}

function fixtureChallenges(context: Context): Challenge[] {
  const { transcript } = context;
  const language = context.settings.language ?? "en";
  return transcript.slice(-2).flatMap((entry, index) => {
    if (entry.kind !== "argument") return [];
    const challenger = transcript.length - 2 + index;
    const previous = transcript.slice(0, challenger).reverse().find((prior) => prior.side !== entry.side);
    if (previous?.kind !== "argument") return [];
    const target = transcript.indexOf(previous);
    const fallacy = detectFixtureFallacy(previous, context);
    if (fallacy?.type !== "slippery_slope" && fallacy?.type !== "straw_man") return [];
    const canonical = fixtureVoice(context, entry.side, translate(language, fallacy.type === "slippery_slope" ? challengeLeap : challengeStraw));
    const patterns = fallacy.type === "slippery_slope"
      ? /(?:one|this) (?:case|point|example)[^.!?]*(?:does not|doesn't|cannot) (?:mean|imply|lead)[^.!?]*(?:every|all|extreme)[^.!?]*/iu
      : /(?:i|my argument) (?:never|did not|didn't) (?:say|claim|require)[^.!?]*(?:all|no exceptions|every)[^.!?]*/iu;
    const challengeQuote = entry.text.includes(canonical) ? canonical : entry.text.match(patterns)?.[0];
    return challengeQuote && fallacy.explanation && fallacy.confidence !== undefined
      ? [{ ...fallacy, type: fallacy.type, explanation: fallacy.explanation, confidence: fallacy.confidence,
        challenger, target, challengeQuote, valid: true }] : [];
  });
}

export function fixtureArguments(motion: Motion, side: Side, language: Language = "en") {
  const [opening, constraint, outcome] = motion.angles;
  return {
    standard: opening.argument[side],
    balanced: constraint.argument[side],
    rebuttal: translate(language, "That constraint matters. {case} That is the trade-off that should decide the default.", { case: outcome.argument[side] }),
    fallacy: `${opening.argument[side]} ${translate(language, fallacyQuote)}`,
    weak: translate(language, side === "agree" ? "Agree" : "Disagree") + ". " + translate(language, "That is all I have to add."),
  };
}

type Argument = Extract<Entry, { kind: "argument" }>;
function playerProfile(argument: Argument, context: Context) {
  if (!context.settings.motion.angles.length) return undefined;
  const samples = fixtureArguments(context.settings.motion, argument.side, context.settings.language);
  return (Object.keys(samples) as (keyof typeof samples)[])
    .find((key) => argument.text === samples[key]);
}

function mentions(text: string, keywords: string[]) {
  const words = new Set(text.toLowerCase().match(/\p{L}+/gu));
  return keywords.filter((word) => words.has(word)).length;
}

function excerpt(text: string) {
  return text.length > 105 ? text.slice(0, 102).trimEnd() + "…" : text;
}

function rating(Logic: number, Counterargument: number, Relevance: number, Consistency: number, Support: number): Ratings {
  return { Logic, Counterargument, Relevance, Consistency, Support };
}

function review(argument: Argument, context: Context): Review {
  const profile = playerProfile(argument, context);
  const player = argument.side === context.settings.player;
  const language = context.settings.language ?? "en";
  const fallacy = detectFixtureFallacy(argument, context);
  if (fallacy) {
    return { ratings: rating(3, 3, 4, 4, 3), reason: translate(language, "The fixture flags an unsupported leap in the quoted passage."), fallacy };
  }
  if (!context.settings.motion.angles.length) {
    return { ratings: rating(4, 3, 4, 3, 3), reason: translate(language, "The judge fallback applied its default rubric score for this motion.") };
  }
  if (!player) {
    return { ratings: rating(4, 3, 4, 4, 3), reason: translate(language, "The scripted response gives a relevant reason and identifies a trade-off.") };
  }
  if (profile === "weak") {
    return { ratings: rating(2, 1, 4, 4, 1), reason: translate(language, "The scripted bare stance supplies no supporting reason.") };
  }
  if (profile === "rebuttal") {
    return { ratings: rating(4, 4, 4, 4, 4), reason: translate(language, "The scripted rebuttal recognizes a constraint and gives a reason to weigh it differently.") };
  }
  if (profile === "balanced" || argument.round === "final") {
    return { ratings: rating(4, 3, 4, 4, 3), reason: translate(language, profile === "balanced"
      ? "The scripted case gives a concrete constraint and a reason to weigh it."
      : "The fixture assigns its default Final Stand score to this submission.") };
  }
  return { ratings: rating(4, 3, 4, 3, 3), reason: translate(language, profile === "standard"
    ? "The scripted opening gives a relevant reason for the position."
    : "The fixture assigns its default regular-round score to this submission.") };
}

export const fixtures: Services = {
  opponent(context) {
    const { motion, player, debateMode } = context.settings;
    const mode = debateMode && debateModes[debateMode];
    const difficulty = context.settings.difficulty ?? (debateMode === "scholar" ? "easy" : debateMode === "keyboard_warrior" ? "warrior" : "medium");
    const language = context.settings.language ?? "en";
    if (!motion.angles.length) return { kind: "argument", passed: true, text: translate(language, "No AI reply was available for this motion.") };
    const side = opposite(player);
    const argumentsByPlayer = context.transcript.filter(
      (entry): entry is Argument => entry.side === player && entry.kind === "argument",
    );
    const latest = argumentsByPlayer.at(-1);
    const pressure = argumentsByPlayer.filter((argument) => playerProfile(argument, context) === "rebuttal").length;
    const earlier = opponentSentences(context.transcript.flatMap((entry) =>
      entry.kind === "argument" && entry.side === side ? [entry.text] : []));
    const voiced = (text: string) => fixtureVoice(context, side, text);
    const fresh = (text: string) => !repeatsOpponentSentence(voiced(text), earlier);
    if (!mode && difficulty === "easy" && pressure >= 3) return { kind: "concede" };
    if (difficulty === "warrior" && pressure >= 2 && typeof context.round === "number" && context.round >= 3 &&
        (!mode || (!!mode.intentionalFallacyEvery && (earlier.size === 0 || (context.round % mode.intentionalFallacyEvery === 0))))) {
      const claim = pressureVariants.map((variant) => translate(language, variant)).find(fresh);
      if (claim) {
        const reply = translate(language, "Sure, let's follow that logic. {claim}", { claim });
        return { kind: "argument", text: voiced(fresh(reply) ? reply : claim) };
      }
    }

    const fallback = motion.angles[((context.round === "final" ? 3 : context.round) - 1) % motion.angles.length];
    const angle = motion.angles.reduce((best, candidate) =>
      mentions(latest?.text ?? "", candidate.keywords) > mentions(latest?.text ?? "", best.keywords) ? candidate : best,
    fallback);
    const ownReason = angle.argument[side];
    const source = mode?.evidence === "required_for_facts" && context.round === 1 ? setupSources(motion.id)[0] : undefined;
    const sourceClaims = {
      workweek: "The UK pilot covered 61 companies and about 2,900 workers.",
      phones: "UNESCO discusses phone restrictions alongside access to technology and teacher preparation.",
      feeds: "Instagram's Following and Favorites views both show posts in chronological order.",
    } as const;
    const sourceClaim = source && Object.hasOwn(sourceClaims, motion.id)
      ? translate(language, sourceClaims[motion.id as keyof typeof sourceClaims]) : undefined;
    const sourced = (text: string): ReturnType<Services["opponent"]> => ({
      kind: "argument", text: voiced(sourceClaim ? `${text} ${sourceClaim}` : text),
      ...(source && sourceClaim && { citations: [{ claim: sourceClaim, source, quote: source.excerpt }] }),
    });
    const detected = latest && mode && detectFixtureFallacy(latest, context);
    const challenge = detected?.type === "slippery_slope" ? translate(language, challengeLeap)
      : detected?.type === "straw_man" ? translate(language, challengeStraw) : undefined;
    if (debateMode === "keyboard_warrior" && language === "ms") {
      const spokenAngles = keyboardWarriorMalayArguments[motion.id];
      const reason = [angle, ...motion.angles.filter((candidate) => candidate !== angle)]
        .map((candidate) => spokenAngles?.[motion.angles.indexOf(candidate)]?.[side] ?? candidate.argument[side])
        .find(fresh) ?? warriorMalayQuestions.find(fresh) ?? ownReason;
      return sourced([challenge, reason].filter(Boolean).join(" "));
    }
    const revisiting = !fresh(ownReason);
    const reason = revisiting
      ? [angle, ...motion.angles.filter((candidate) => candidate !== angle)]
        .flatMap((candidate) => candidate.argument[side].split(/(?<=[.!?])\s+/u))
        .find(fresh)
      : ownReason;
    if (!latest) {
      return sourced(translate(language, difficulty === "warrior"
        ? "Let's start with the obvious trade-off. {reason}" : "Here's how I see it. {reason}", { reason: ownReason }));
    }
    const quote = turnLanguage(latest.text, language) === language
      ? `“${excerpt(latest.text)}”` : translate(language, "your latest point");
    const strong = playerProfile(latest, context) === "rebuttal";
    const reaction = translate(language, ({
      easy: strong ? "Fair point on {quote} I'd narrow my stance to cases where this trade-off still holds." : "I see your point in {quote}",
      medium: strong ? "{quote} raises a fair objection. I still think the broader case holds." : "On {quote}, here's the trade-off I'd weigh.",
      warrior: strong ? "{quote} finally puts a real constraint on the table. It still leaves this part out." : "{quote} skips a fairly obvious trade-off.",
    } as const)[difficulty], { quote });
    const alternatives = [
      "I brought this up before, so let me put it another way in response to {quote}.",
      "Coming back to {quote}, I still have one concern.",
      "I think we're still looking at {quote} differently.",
      "I hear you on {quote}, and here's where I'd push back.",
      "I see why you brought up {quote}.",
    ] as const;
    const punctuated = /[.!?]$/.test(reaction) ? reaction : `${reaction}.`;
    const transition = (!revisiting && fresh(punctuated) ? punctuated : undefined)
      ?? alternatives.map((label) => translate(language, label, { quote })).find(fresh)
      ?? "";
    const question = [
      "If we tried your approach tomorrow, who would take responsibility if it didn't work?",
      "What would convince you that my approach works better in practice?",
      "Before we settle this, how would you handle a case where your plan doesn't fit?",
    ] as const;
    const supportingText = reason ?? question.map((label) => translate(language, label)).find(fresh) ?? "";
    return sourced([challenge ?? transition, supportingText].filter(Boolean).join(" "));
  },
  judge(context, [agree, disagree]) {
    const reviewWithEvidence = (argument: Argument) => {
      const evidence = context.settings.debateMode && fixtureEvidence(argument, context);
      return { ...review(argument, context), ...(evidence && { evidence }) };
    };
    const reviews = { agree: reviewWithEvidence(agree), disagree: reviewWithEvidence(disagree) };
    const sum = (ratings: Ratings) => Object.values(ratings).reduce((total, value) => total + value, 0);
    const difference = sum(reviews.agree.ratings) - sum(reviews.disagree.ratings);
    const comment = difference === 0
      ? translate(context.settings.language ?? "en", "The fixture gave both sides the same rubric score.")
      : reviews[difference > 0 ? "agree" : "disagree"].reason;
    return { reviews, comment, ...(context.settings.debateMode && { challenges: fixtureChallenges(context) }) };
  },
  breakTie(context, exchange) {
    const { motion } = context.settings;
    const evidenceFor = (argument: Argument) => {
      const opposingArguments = context.transcript.filter(
        (entry): entry is Argument => entry.kind === "argument" && entry.side === opposite(argument.side),
      );
      const strongest = opposingArguments.reduce((best, candidate) => {
        const total = (entry: Argument) => Object.values(review(entry, context).ratings).reduce((sum, value) => sum + value, 0);
        return total(candidate) >= total(best) ? candidate : best;
      });
      const angle = motion.angles.reduce((best, candidate) =>
        mentions(strongest.text, candidate.keywords) > mentions(strongest.text, best.keywords) ? candidate : best,
      motion.angles[0]);
      const quote = excerpt(strongest.text);
      const citesPoint = argument.text.toLowerCase().includes(quote.toLowerCase());
      return { quote, citesPoint, overlap: mentions(argument.text, angle?.keywords ?? []) };
    };
    const [agree, disagree] = exchange.map(evidenceFor);
    const directness = Number(agree.citesPoint) - Number(disagree.citesPoint) || agree.overlap - disagree.overlap;
    const winner = directness > 0 ? "agree" : "disagree";
    const evidence = winner === "agree" ? agree : disagree;
    const language = context.settings.language ?? "en";
    const explanation = translate(language, directness === 0
      ? "Both sides matched the same fixture rebuttal cues. Disagree takes the tie as the direct respondent in the final exchange."
      : evidence.citesPoint
        ? "{side} directly referenced the opposing side's strongest scored point, “{quote}”."
        : "{side} addressed more of the fixture cues for the opposing side's strongest scored point, “{quote}”.", {
      side: translate(language, winner === "agree" ? "Agree" : "Disagree"), quote: evidence.quote,
    });
    return { winner, explanation };
  },
};
