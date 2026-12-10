import { exportConsentedResponses, responseOrder } from "./study-materials.mjs";

const rubricH1 = ["Logic", "Counterargument", "Relevance", "Consistency", "Support"];
const rubricH2 = ["logic", "relevance", "counterargument", "context", "naturalness", "persuasiveness"];
const emotions = ["comfort", "frustration", "anger", "relaxation"];
const experience = ["entertaining", "expressing", "understood", "challenging", "fair", "specialMoves", "satisfied", "practice", "replay"];

const ratio = (n, denominator) => denominator ? n / denominator : null;
const mean = (values) => ratio(values.reduce((sum, value) => sum + value, 0), values.length);
const winner = (agree, disagree) => agree > disagree ? "agree" : agree < disagree ? "disagree" : "tie";
const metrics = (values) => ({ count: values.length, mean: mean(values) });
const complete = (values) => values.length && values.every((value) => typeof value === "number") ? mean(values) : null;

function ranks(values) {
  const sorted = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const result = [];
  for (let start = 0; start < sorted.length;) {
    let end = start + 1;
    while (end < sorted.length && sorted[end].value === sorted[start].value) end++;
    const rank = (start + 1 + end) / 2;
    for (let index = start; index < end; index++) result[sorted[index].index] = rank;
    start = end;
  }
  return result;
}

function spearman(first, second) {
  if (first.length < 2) return null;
  const a = ranks(first), b = ranks(second);
  const aMean = mean(a), bMean = mean(b);
  let covariance = 0, varianceA = 0, varianceB = 0;
  for (let index = 0; index < a.length; index++) {
    const x = a[index] - aMean, y = b[index] - bMean;
    covariance += x * y;
    varianceA += x * x;
    varianceB += y * y;
  }
  return ratio(covariance, Math.sqrt(varianceA * varianceB));
}

function h1(records, index) {
  const grouped = Map.groupBy(records, (row) => row.itemId);
  const human = [], ai = [];
  let matched = 0, winnerAgreement = 0, humanPairs = 0, humanAgree = 0, excluded = 0, insufficient = 0;
  for (const [id, rows] of grouped) {
    const artifact = index.get(id);
    const model = artifact?.H1.judge?.reviews;
    if (!model) continue;
    const participantScores = [];
    for (const row of rows) {
      if (artifact.H1.authorIds?.includes(row.participantId)) {
        excluded++;
        continue;
      }
      const a = complete(rubricH1.map((criterion) => row.answers.agree[criterion.toLowerCase()]));
      const b = complete(rubricH1.map((criterion) => row.answers.disagree[criterion.toLowerCase()]));
      if (a !== null && b !== null) participantScores.push([a, b]);
      else insufficient++;
    }
    const humanWinners = participantScores.map(([a, b]) => winner(a, b));
    for (let first = 0; first < humanWinners.length; first++) {
      for (let second = first + 1; second < humanWinners.length; second++) {
        humanPairs++;
        if (humanWinners[first] === humanWinners[second]) humanAgree++;
      }
    }
    if (!participantScores.length) continue;
    const [a, b] = [0, 1].map((side) => mean(participantScores.map((scores) => scores[side])));
    const [ma, mb] = ["agree", "disagree"].map((side) => complete(rubricH1.map((key) => model[side].ratings[key])));
    if (ma === null || mb === null) continue;
    human.push(a, b);
    ai.push(ma, mb);
    matched++;
    if (winner(a, b) === winner(ma, mb)) winnerAgreement++;
  }
  return {
    matchedPairs: matched, matchedArguments: ai.length, excludedSelfRatings: excluded, incompleteRubrics: insufficient,
    spearman: spearman(human, ai), meanAbsoluteError: mean(human.map((score, index) => Math.abs(score - ai[index]))),
    winnerAgreement: ratio(winnerAgreement, matched), interRaterWinnerAgreement: ratio(humanAgree, humanPairs), humanPairs,
  };
}

function h2(records, index) {
  const differences = [];
  let hybrid = 0, llmOnly = 0, ties = 0, missingPreferences = 0;
  for (const row of records) {
    const { id, runs } = index.get(row.itemId)?.H2 ?? {};
    if (!runs?.every(({ move }) => move?.kind === "argument")) continue;
    const order = responseOrder({ id, responses: runs }, row.participantId);
    const { a, b, preference } = row.answers;
    const first = complete(rubricH2.map((criterion) => a[criterion]));
    const second = complete(rubricH2.map((criterion) => b[criterion]));
    const hybridFirst = order[0].event.condition === "hybrid";
    if (first !== null && second !== null) differences.push(hybridFirst ? first - second : second - first);
    if (preference === "Equal") ties++;
    else if (preference === null) missingPreferences++;
    else if (order[preference === "A" ? 0 : 1].event.condition === "hybrid") hybrid++;
    else llmOnly++;
  }
  return { hybrid, llmOnly, ties, missingPreferences, hybridNonTiedPreference: ratio(hybrid, hybrid + llmOnly),
    hybridMinusLlmOnly: metrics(differences) };
}

function h3(records) {
  const changes = Object.fromEntries(emotions.map((field) => {
    const paired = records.filter(({ answers }) => answers.pre[field] !== null && answers.post[field] !== null)
      .map(({ answers }) => answers.post[field] - answers.pre[field]);
    return [field, { ...metrics(paired), missingPairs: records.length - paired.length,
      increased: paired.filter((value) => value > 0).length, decreased: paired.filter((value) => value < 0).length,
      equal: paired.filter((value) => value === 0).length }];
  }));
  const ratings = Object.fromEntries(experience.map((field) =>
    [field, metrics(records.map(({ answers }) => answers.experience[field]).filter((value) => value !== null))]));
  return { sessions: records.length, finished: records.filter(({ answers }) => answers.settings.finished === true).length,
    changes, ratings, suggestions: records.filter(({ answers }) => answers.suggestions).length,
    frustrations: records.filter(({ answers }) => answers.frustrations).length };
}

function h4(records, index) {
  const empty = () => ({ responses: 0, supported: 0, contradicted: 0, unclear: 0, citedClaims: 0,
    checkedLinks: 0, supportingLinks: 0, unavailableLinks: 0, ratings: [] });
  const buckets = { off: empty(), on: empty() };
  for (const row of records) {
    const { id, runs } = index.get(row.itemId)?.H4 ?? {};
    if (!runs?.every(({ move }) => move?.kind === "argument")) continue;
    const order = responseOrder({ id, responses: runs }, row.participantId);
    for (const [index, response] of ["A", "B"].entries()) {
      const bucket = buckets[order[index].retrieval ? "on" : "off"];
      bucket.responses++;
      const links = row.answers.citations.filter((link) => link.response === response && link.claimId && link.citationId);
      const claims = row.answers.claims.filter((claim) => claim.response === response && claim.claimId && claim.verdict);
      for (const claim of claims) {
        if (claim.verdict === "Supported") bucket.supported++;
        else if (claim.verdict === "Contradicted") bucket.contradicted++;
        else bucket.unclear++;
        if (links.some(({ claimId }) => claimId === claim.claimId)) bucket.citedClaims++;
      }
      for (const link of links) {
        if (!claims.some(({ claimId }) => claimId === link.claimId)) continue;
        if (link.verdict === "Unavailable") bucket.unavailableLinks++;
        else if (link.verdict) {
          bucket.checkedLinks++;
          if (link.verdict === "Supports") bucket.supportingLinks++;
        }
      }
      const rating = row.answers.relevance[response.toLowerCase()];
      if (rating !== null) bucket.ratings.push(rating);
    }
  }
  return Object.fromEntries(Object.entries(buckets).map(([arm, { ratings, ...row }]) => {
    const assessed = row.supported + row.contradicted;
    const claims = assessed + row.unclear;
    return [arm, { ...row, claims, factualAccuracy: ratio(row.supported, assessed),
      unsupportedClaimRate: ratio(row.contradicted + row.unclear, claims),
      citationCorrectness: ratio(row.supportingLinks, row.checkedLinks), citationCoverage: ratio(row.citedClaims, claims),
      relevance: metrics(ratings) }];
  }));
}

export function analyzeHuman(rawRecords, candidates) {
  const records = exportConsentedResponses(rawRecords);
  const index = new Map();
  for (const row of candidates) for (const study of ["H1", "H2", "H4"]) index.set(row[study].id, row);
  const group = (study) => records.filter((row) => row.study === study);
  const coverage = Object.fromEntries(["H1", "H2", "H3", "H4"].map((study) => {
    const rows = group(study);
    const languages = Object.fromEntries([...Map.groupBy(rows, (row) =>
      row.study === "H3" ? row.answers.settings.language ?? "unknown" : index.get(row.itemId)?.language ?? "unknown")]
      .map(([key, value]) => [key, value.length]));
    return [study, { participants: new Set(rows.map(({ participantId }) => participantId)).size, records: rows.length, languages,
      missingCandidate: study === "H3" ? 0 : rows.filter(({ itemId }) => !index.has(itemId)).length }];
  }));
  return { coverage, H1: h1(group("H1"), index), H2: h2(group("H2"), index), H3: h3(group("H3")), H4: h4(group("H4"), index) };
}
