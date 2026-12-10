import type { Entry } from "./game.ts";
import type { Language } from "./opponent.ts";

const acknowledgment = /^(?:yes|no|ok(?:ay)?|agreed|i (?:agree|disagree)|fair point|setuju|tak setuju|baik|ya|oke[yi]|네|예|동의합니다|그렇습니다)[.!?。！？]*$/iu;
const maximumPoints = 3;

export function summarizeSpeech(entry: Entry | undefined, language: Language) {
  if (entry?.kind !== "argument" || entry.passed) return { points: [], fullText: "" };
  const segmenter = new Intl.Segmenter(language, { granularity: "sentence" });
  const messages = entry.messages?.length ? entry.messages : [entry];
  const seen = new Set<string>();
  const groups = messages.map(({ text }) => text.split(/\r?\n/).flatMap((line) =>
    Array.from(segmenter.segment(line), ({ segment }) => segment.trim()),
  ).flatMap((text) => {
    const key = text.toLowerCase().replace(/\s+/g, " ").replace(/[.!?。！？]+$/u, "");
    if (!key || seen.has(key) || acknowledgment.test(text)) return [];
    const index = seen.size;
    seen.add(key);
    return [{ text, index }];
  })).filter((group) => group.length > 0);
  const firstPoints = groups.map(([point]) => point);
  const selected = firstPoints.length > maximumPoints
    ? [firstPoints[0], firstPoints[Math.floor(firstPoints.length / 2)], firstPoints[firstPoints.length - 1]]
    : [...firstPoints, ...groups.flatMap((group) => group.slice(1))].slice(0, maximumPoints);
  const points = selected.sort((a, b) => a.index - b.index).map(({ text }) => {
    if (text.length <= 240) return text;
    const prefix = Array.from(text).slice(0, 237).join("");
    const space = prefix.lastIndexOf(" ");
    return `${space >= 180 ? prefix.slice(0, space) : prefix}…`;
  });
  return { points: points.length ? points : [entry.text], fullText: entry.text };
}
