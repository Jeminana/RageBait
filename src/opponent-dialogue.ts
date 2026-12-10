function sentenceKeys(text: string) {
  return text.replace(/“[^”]*”/gu, " ")
    .split(/(?<=[.!?])\s+|\n+/u)
    .map((sentence) => sentence.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim())
    .filter(Boolean);
}

export function repeatsOpponentSentence(text: string, earlierSentences: ReadonlySet<string>) {
  return sentenceKeys(text).some((sentence) => earlierSentences.has(sentence));
}

export function opponentSentences(previousReplies: readonly string[]) {
  return new Set(previousReplies.flatMap(sentenceKeys));
}
