function sentenceKeys(text: string) {
  return text.replace(/“[^”]*”/gu, " ")
    .split(/(?<=[.!?])\s+|\n+/u)
    .map((sentence) => sentence.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim())
    .filter(Boolean);
}

export function repeatsOpponentSentence(text: string, earlierSentences: ReadonlySet<string>) {
  return sentenceKeys(text).some((sentence) => earlierSentences.has(sentence));
}

export function repeatsOpponentReason(text: string, earlierSentences: ReadonlySet<string>) {
  const reason = sentenceKeys(text).at(-1)?.split(" ") ?? [];
  for (const previous of earlierSentences) {
    const words = previous.split(" ");
    const sharedLength = Math.max(8, Math.ceil(Math.min(reason.length, words.length) * 0.6));
    for (let start = 0; start + sharedLength <= reason.length; start++) {
      const phrase = reason.slice(start, start + sharedLength).join(" ");
      if (` ${previous} `.includes(` ${phrase} `)) return true;
    }
  }
  return false;
}

export function opponentSentences(previousReplies: readonly string[]) {
  return new Set(previousReplies.flatMap(sentenceKeys));
}
