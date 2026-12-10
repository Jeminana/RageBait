export const debateModeVersion = "debate-modes-1";
export const debateModeIds = ["keyboard_warrior", "debater", "scholar"] as const;
export type DebateMode = typeof debateModeIds[number];
export const confirmedChallengeConfidence = 0.75;

export const debateModes = {
  keyboard_warrior: {
    title: "Keyboard Warrior",
    description: "Face a provocative and unpredictable opponent who may use misleading reasoning to win. Recognize manipulation and expose logical fallacies.",
    aggressiveness: "sharp but argument-focused", sarcasm: "frequent", profanity: true,
    intentionalFallacyEvery: 3, fallacyPenalty: "challenged", evidence: "optional", unsupportedEvidenceDamage: 0, retrieval: "opt_in",
    persuasiveness: "competitive rhetoric", concession: "defend your side stubbornly",
    strategy: "Start with credible reasoning. When the turn permits, a subtle straw man, red herring, false dilemma, shifting goalposts or hasty generalization can sharpen an otherwise relevant argument. Vary tactics with the exchange and stay on topic.",
  },
  debater: {
    title: "Debater",
    description: "Challenge a persuasive opponent who prioritizes logical reasoning and effective counterarguments. Win by constructing stronger arguments.",
    aggressiveness: "firm and civil", sarcasm: "off", profanity: false,
    intentionalFallacyEvery: 0, fallacyPenalty: "challenged", evidence: "encouraged", unsupportedEvidenceDamage: 0, retrieval: "factual",
    persuasiveness: "strong counterarguments", concession: "acknowledge strong arguments while defending your position",
    strategy: "Challenge claims, premises and implicit assumptions using relevant examples or analogies. Remain consistent across rounds and avoid fallacies and personal insults.",
  },
  scholar: {
    title: "Scholar",
    description: "Debate a calm, evidence-driven opponent who values factual accuracy, credible sources and rigorous reasoning.",
    aggressiveness: "calm, analytical and professional", sarcasm: "off", profanity: false,
    intentionalFallacyEvery: 0, fallacyPenalty: "automatic", evidence: "required_for_facts", unsupportedEvidenceDamage: 2, retrieval: "every_turn",
    persuasiveness: "rigorous reasoning and reliable evidence", concession: "concede individual points when credible evidence contradicts them",
    strategy: "Cite retrieved sources for significant factual claims. Prefer primary or curated sources. State uncertainty and distinguish facts, preferences, assumptions and hypotheticals. Avoid unsupported generalizations, fallacies, personal insults and aggressive language.",
  },
} as const;

export function isDebateMode(value: unknown): value is DebateMode {
  return debateModeIds.some((mode) => mode === value);
}

export function modeIntensity<T extends "respectful" | "casual" | "heated">(mode: DebateMode | undefined, intensity: T) {
  if (mode === "scholar" || (mode === "debater" && intensity === "heated")) return "respectful";
  return intensity;
}
