import { rulesAnalyzer } from "./analysis/rules.ts";
import type { AnalysisInput, Turn } from "./analysis/contract.ts";

export type Source = { id: string; title: string; url: string; excerpt: string };
export type Citation = { claim: string; source: Source; quote: string };
export type Retrieval = {
  status: "off" | "local" | "found" | "empty" | "unavailable";
  sources: Source[];
};

const knowledge: Record<string, { query: string; source: Source }> = {
  workweek: {
    query: "four-day workweek United Kingdom trial",
    source: {
      id: "kb-uk-workweek", title: "4 Day Week Global · UK pilot",
      url: "https://www.4dayweek.com/uk-pilot-results",
      excerpt: "Reports from the 2022 UK pilot cover 61 companies and about 2,900 workers. The trial was a six-month pilot among participating employers.",
    },
  },
  phones: {
    query: "mobile phones in school classroom restrictions",
    source: {
      id: "kb-unesco-education", title: "UNESCO · Technology in education",
      url: "https://www.unesco.org/gem-report/en/publication/technology",
      excerpt: "UNESCO's 2023 Global Education Monitoring Report discusses classroom mobile-phone use and restrictions alongside questions of technology access, regulation and teacher preparation.",
    },
  },
  feeds: {
    query: "Instagram chronological feed Following Favorites",
    source: {
      id: "kb-meta-feeds", title: "Meta · Instagram Following and Favorites",
      url: "https://about.fb.com/news/2022/03/two-new-ways-to-control-your-instagram-feed/",
      excerpt: "Instagram announced Following and Favorites in 2022. Both optional views display posts in chronological order.",
    },
  },
};

export function setupSources(motionId: string): Source[] {
  const entry = Object.hasOwn(knowledge, motionId) ? knowledge[motionId] : undefined;
  return entry ? [entry.source] : [];
}

export function needsLookup(input: AnalysisInput): boolean {
  if (input.language !== "en") {
    return /\d|(?:통계|보고서|연구에 따르면)|\b(?:according to|report|survey|study|statistik|kajian|laporan|menurut)\b/i.test(input.turn.text);
  }
  const type = rulesAnalyzer.claimType(input);
  return type === "factual" || type === "mixed";
}

type WikipediaPage = { pageid: number; title: string; fullurl: string; extract: string; index?: number };
function wikiSource(value: unknown): (Source & { rank: number }) | null {
  if (!value || typeof value !== "object") return null;
  const page = value as Partial<WikipediaPage>;
  if (typeof page.title !== "string" || !page.title.trim() || typeof page.pageid !== "number" ||
      typeof page.extract !== "string" || !page.extract.trim() || typeof page.fullurl !== "string" ||
      !page.fullurl.startsWith("https://en.wikipedia.org/wiki/")) return null;
  return {
    id: `wiki-${page.pageid}`, title: page.title, url: page.fullurl,
    excerpt: page.extract.trim().slice(0, 740), rank: page.index ?? Number.MAX_SAFE_INTEGER,
  };
}

export async function retrieveSources(
  motionId: string, motion: string, language: string, latest: Turn | undefined,
  options: { enabled: boolean; request?: typeof fetch; timeoutMs?: number },
): Promise<Retrieval> {
  if (!options.enabled) return { status: "off", sources: [] };
  const local = setupSources(motionId);
  const entry = Object.hasOwn(knowledge, motionId) ? knowledge[motionId] : undefined;
  if (!entry || !latest || !needsLookup({ language, motion, turn: latest, history: [] })) {
    return { status: "local", sources: local };
  }

  const url = new URL("https://en.wikipedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query", generator: "search", gsrsearch: entry.query, gsrnamespace: "0", gsrlimit: "4",
    prop: "extracts|info", exintro: "1", explaintext: "1", exlimit: "4", inprop: "url", format: "json", formatversion: "2",
  }).toString();
  try {
    const response = await (options.request ?? fetch)(url, {
      signal: AbortSignal.timeout(options.timeoutMs ?? 3500), redirect: "error",
      headers: { "user-agent": "RageBait/0.1 (local debate research demo)" },
    });
    if (!response.ok) return { status: "unavailable", sources: local };
    const result = await response.json();
    if (!result || result.error) return { status: "unavailable", sources: local };
    const pages: unknown[] = Array.isArray(result.query?.pages) ? result.query.pages : [];
    const ranked = pages.map(wikiSource).filter((item) => item !== null).sort((a, b) => a.rank - b.rank);
    const results: Source[] = ranked.map(({ id, title, url, excerpt }) => ({ id, title, url, excerpt }));
    return { status: results.length ? "found" : "empty", sources: [...local, ...results].slice(0, 5) };
  } catch {
    return { status: "unavailable", sources: local };
  }
}

export function linkCitations(value: unknown, text: string, sources: readonly Source[]): Citation[] {
  if (!Array.isArray(value)) return [];
  const linked: Citation[] = [];
  for (const entry of value.slice(0, 8)) {
    if (!entry || typeof entry !== "object") continue;
    const { claim, sourceId, quote } = entry as Record<string, unknown>;
    const source = sources.find(({ id }) => id === sourceId);
    if (source && typeof claim === "string" && claim.trim().length >= 8 && text.includes(claim) &&
        typeof quote === "string" && quote.trim().length >= 12 && source.excerpt.includes(quote) &&
        !linked.some((item) => item.claim === claim && item.source.id === source.id)) {
      linked.push({ claim, source, quote });
    }
  }
  return linked;
}

export function readTurnCitations(value: unknown, text: string): Citation[] {
  if (!Array.isArray(value)) return [];
  const cited: Source[] = [];
  const claimed = [];
  for (const item of value.slice(0, 8)) {
    const source = item?.source;
    if (typeof source?.id !== "string" || typeof source?.title !== "string" || typeof source?.url !== "string" ||
      typeof source?.excerpt !== "string" || source.title.length > 160 || source.excerpt.length > 740) continue;
    const local = Object.values(knowledge).find((entry) => entry.source.id === source.id)?.source;
    if (local) cited.push(local);
    else if (/^wiki-\d+$/u.test(source.id) && source.url.startsWith("https://en.wikipedia.org/wiki/")) {
      cited.push({ id: source.id, title: source.title, url: source.url, excerpt: source.excerpt });
    } else continue;
    claimed.push({ claim: item.claim, quote: item.quote, sourceId: source.id });
  }
  return linkCitations(claimed, text, cited);
}
