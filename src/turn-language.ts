import type { Language } from "./opponent.ts";

const korean = /\p{Script=Hangul}/u;
const malay = /\b(?:ada|aku|anda|apa|awak|bahawa|bagi|balik|boleh|cakap|dah|dalam|daripada|dengan|hingga|hujah|ini|itu|juga|kalau|kau|kena|kerana|kita|lah|macam|mereka|nak|ni|oleh|patut|pekerja|pelanggan|sahaja|saya|sebab|sebabnya|selepas|semua|setuju|supaya|susah|tak|tanpa|tapi|telah|tetap|tetapi|tidak|tu|untuk|walaupun|yang)\b/gi;
const english = /\b(?:actually|although|always|and|are|because|but|could|coverage|does|doesn['’]t|enough|every|for|good|great|having|however|instead|is|just|like|maybe|meetings?|need|needs|only|point|quite|really|shifts?|should|some|staffing|still|that|the|their|there|they|this|though|through|unless|until|very|was|were|which|while|workload|would|you|your)\b/gi;
const englishClauses = /\b(?:i\s+(?:think|feel|agree|disagree|want|believe)|you\s+(?:said|think|can|should)|(?:it|they|we)\s+(?:is|are|can|should|might)|but\s+(?:i|you|it|we|they))\b/i;

export function turnLanguage(text: string, preferred: Language): Language | "mixed" {
  const malayCount = text.match(malay)?.length ?? 0;
  const englishCount = text.match(english)?.length ?? 0;
  const hasKorean = korean.test(text);
  if (hasKorean && (malayCount || englishCount)) return "mixed";
  if (hasKorean) return "ko";
  if (malayCount && englishCount) return "mixed";
  if (malayCount) return "ms";
  if (englishCount) return "en";
  return preferred;
}

export function followsReplyLanguage(text: string, language: Language) {
  const hasKorean = korean.test(text);
  if (language === "ko" && !hasKorean) return false;
  if (language !== "ko" && hasKorean) return false;
  const malayCount = text.match(malay)?.length ?? 0;
  const englishCount = text.match(english)?.length ?? 0;
  if (language === "ms") {
    return !englishClauses.test(text) && (englishCount === 0 || englishCount < malayCount);
  }
  if (language === "ko") return !englishClauses.test(text) && englishCount < 2 && malayCount < 2;
  return malayCount === 0 || (malayCount === 1 && englishCount > 1);
}

const malayDebateWords = {
  customer: "pelanggan",
  customers: "pelanggan",
  shift: "syif",
  shifts: "syif",
  staffing: "keperluan pekerja",
  meeting: "mesyuarat",
  meetings: "mesyuarat",
  workload: "beban kerja",
};

export function localizeReplyWords(text: string, language: Language) {
  if (language !== "ms") return text;
  return text.replace(/\b(?:customers?|shifts?|staffing|meetings?|workload)\b/gi, (word) => {
    const replacement = malayDebateWords[word.toLowerCase() as keyof typeof malayDebateWords];
    return word[0] === word[0].toUpperCase() ? replacement[0].toUpperCase() + replacement.slice(1) : replacement;
  });
}

export function keyboardWarriorMalay(text: string) {
  return text.replace(/“[^”]*”|"[^"]*"|\b(saya|awak|anda)\b/giu, (match, pronoun: string | undefined) => {
    if (!pronoun) return match;
    const word = pronoun.toLowerCase() === "saya" ? "aku" : "kau";
    return pronoun[0] === pronoun[0].toUpperCase() ? word[0].toUpperCase() + word.slice(1) : word;
  });
}
