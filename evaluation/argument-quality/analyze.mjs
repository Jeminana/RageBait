import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";
import { analyzeHuman } from "../analysis_scripts/human-metrics.mjs";
import { rubric, sides } from "../../src/game.ts";
import { categoryNames, loadDataset, total, winner } from "./experiment.mjs";
import { legacyH1Records } from "./import-responses.mjs";

const mean = (values) => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
const absolute = (first, second) => Math.abs(first - second);
const keys = rubric.map((criterion) => criterion.toLowerCase());
const orders = ["AD", "DA"];
const methods = ["B", "C"];
const successful = (row) => row?.status === "ok" && row.prediction !== null;
const countMap = (values) => Object.fromEntries([...Map.groupBy(values, (value) => value)]
  .map(([value, bucket]) => [value, bucket.length]));

function proportion(numerator, denominator) {
  if (!denominator) return { numerator, denominator, value: null, interval95: null };
  const value = numerator / denominator;
  const z = 1.959963984540054;
  const scale = 1 + z ** 2 / denominator;
  const middle = (value + z ** 2 / (2 * denominator)) / scale;
  const radius = z * Math.sqrt(value * (1 - value) / denominator + z ** 2 / (4 * denominator ** 2)) / scale;
  return { numerator, denominator, value, interval95: [Math.max(0, middle - radius), Math.min(1, middle + radius)] };
}

function ranks(values) {
  const sorted = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const result = [];
  for (let start = 0; start < sorted.length;) {
    let end = start + 1;
    while (end < sorted.length && sorted[end].value === sorted[start].value) end++;
    for (let at = start; at < end; at++) result[sorted[at].index] = (start + 1 + end) / 2;
    start = end;
  }
  return result;
}

export function spearman(first, second) {
  if (first.length < 2 || first.length !== second.length) return null;
  const a = ranks(first), b = ranks(second);
  const x = mean(a), y = mean(b);
  let covariance = 0, varianceA = 0, varianceB = 0;
  for (let index = 0; index < a.length; index++) {
    covariance += (a[index] - x) * (b[index] - y);
    varianceA += (a[index] - x) ** 2;
    varianceB += (b[index] - y) ** 2;
  }
  return varianceA && varianceB ? covariance / Math.sqrt(varianceA * varianceB) : null;
}

function bootstrap(items, statistic) {
  if (items.length < 2) return null;
  let seed = 728931;
  const samples = [];
  for (let replicate = 0; replicate < 2000; replicate++) {
    const resampled = Array.from({ length: items.length }, () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return items[Math.floor(seed / 2 ** 32 * items.length)];
    });
    const estimate = statistic(resampled);
    if (estimate !== null) samples.push(estimate);
  }
  if (!samples.length) return null;
  samples.sort((a, b) => a - b);
  return { interval95: [samples[Math.floor(.025 * (samples.length - 1))], samples[Math.floor(.975 * (samples.length - 1))]],
    validResamples: samples.length };
}

export function consensus(records) {
  const pairs = new Map();
  let dyads = 0, same = 0;
  for (const [pairId, rows] of Map.groupBy(records, ({ pairId }) => pairId)) {
    if (rows.length !== 3) continue;
    const votes = countMap(rows.map(({ stronger }) => stronger));
    for (let first = 0; first < rows.length; first++) {
      for (let second = first + 1; second < rows.length; second++) {
        dyads++;
        if (rows[first].stronger === rows[second].stronger) same++;
      }
    }
    const majority = Object.keys(votes).find((vote) => votes[vote] >= 2);
    const ratings = Object.fromEntries(sides.map((side) => [side,
      Object.fromEntries(rubric.map((criterion, i) =>
        [criterion, mean(rows.map((row) => row.ratings[side][keys[i]]))]))]));
    pairs.set(pairId, { preference: majority ?? "split", ratings });
  }
  return { pairs, interRater: { numerator: same, denominator: dyads, value: dyads ? same / dyads : null } };
}

function scoreStats(pairs, stage, withIntervals) {
  const onArguments = (items, transform) => items.flatMap(({ human, judge }) =>
    sides.map((side) => transform(human.ratings[side], judge[stage][side])));
  const criterionMae = (items) => mean(onArguments(items, (h, j) => rubric.map((key) => absolute(h[key], j[key]))).flat());
  const totalMae = (items) => mean(onArguments(items, (h, j) => absolute(total(h), total(j))));
  const rho = (items) => {
    const totals = onArguments(items, (h, j) => [total(h), total(j)]);
    return spearman(totals.map(([h]) => h), totals.map(([, j]) => j));
  };
  const perCriterion = Object.fromEntries(rubric.map((key) =>
    [key, mean(onArguments(pairs, (h, j) => absolute(h[key], j[key])))]));
  const metric = (estimate) => ({ value: estimate(pairs), ...(withIntervals && { bootstrap: bootstrap(pairs, estimate) }) });
  return { pairs: pairs.length, arguments: pairs.length * 2, criterionMae: metric(criterionMae),
    totalMae: metric(totalMae), spearman: metric(rho), perCriterionMae: perCriterion };
}

function stability(matches) {
  const drift = (stage) => mean(matches.flatMap(([first, second]) => sides.flatMap((side) => rubric.map((key) =>
    absolute(first[stage][side][key], second[stage][side][key])))));
  return {
    comparable: matches.length,
    winnerFlips: proportion(matches.filter(([first, second]) => first.prediction !== second.prediction).length, matches.length),
    exactRaw: proportion(matches.filter(([first, second]) => sides.every((side) =>
      rubric.every((key) => first.raw[side][key] === second.raw[side][key]))).length, matches.length),
    exactPostCap: proportion(matches.filter(([first, second]) => sides.every((side) =>
      rubric.every((key) => first.scored[side][key] === second.scored[side][key]))).length, matches.length),
    rawCriterionDrift: drift("raw"), postCapCriterionDrift: drift("scored"),
  };
}

export function analyze(dataset, rows, imported = null) {
  const records = imported?.records ?? [];
  const human = consensus(records);
  const ids = new Set(dataset.pairs.map(({ id }) => id));
  const primary = rows.filter((row) => ids.has(row.pairId) && row.repeat === 0 && !row.probe);
  const lookup = new Map(rows.map((row) =>
    [JSON.stringify([row.pairId, row.method, row.order, row.repeat, row.probe]), row]));
  if (lookup.size !== rows.length) throw new Error("Duplicate model evaluation records.");
  const find = (id, method, order, repeat = 0, probe = null) =>
    lookup.get(JSON.stringify([id, method, order, repeat, probe]));
  const summary = Object.fromEntries(["A", ...methods].map((method) => {
    const logged = primary.filter((row) => row.method === method);
    const finished = logged.filter(successful);
    const expected = dataset.pairs.length * (method === "A" ? 1 : 2);
    const result = {
      expected, logged: logged.length, complete: finished.length,
      attemptFailures: logged.reduce((sum, row) => sum + row.attempts.filter(({ failure }) => failure).length, 0),
      failed: logged.filter(({ status }) => status === "failed").length,
      incompleteDetection: logged.filter(({ status, prediction }) => status === "ok" && prediction === null).length,
      retried: logged.filter(({ attempts }) => attempts.length > 1).length,
      completion: proportion(finished.length, expected),
      outcomes: countMap(finished.map(({ prediction }) => prediction)),
      meanLatencyMs: mean(logged.map(({ elapsedMs }) => elapsedMs)), meanCompletedLatencyMs: mean(finished.map(({ elapsedMs }) => elapsedMs)),
    };
    if (method !== "A") {
      const pairRuns = (secondOrder, repeat) => [...ids].map((id) =>
        [find(id, method, "AD"), find(id, method, secondOrder, repeat)]).filter((group) => group.every(successful));
      result.order = stability(pairRuns("DA", 0));
      result.repeat = stability(pairRuns("AD", 1));
      const probes = rows.filter((row) => row.method === method && row.probe);
      const original = probes.find((row) => row.probe === "original" && successful(row));
      const padded = probes.find((row) => row.probe === "padded" && successful(row));
      result.practiceLengthProbe = original && padded ? {
        pairId: original.pairId, rawAgreeDelta: total(padded.raw.agree) - total(original.raw.agree),
        postCapAgreeDelta: padded.totals.agree - original.totals.agree,
        originalWinner: original.prediction, paddedWinner: padded.prediction,
      } : null;
    }
    return [method, result];
  }));

  const completedPairs = (pairSet, order) => pairSet.map((id) => ({
    id, reference: human.pairs.get(id), B: find(id, "B", order), C: find(id, "C", order),
  })).filter((row) => successful(row.B) && successful(row.C));
  const preferenceRows = (pairs) => pairs.filter(({ reference }) => reference && reference.preference !== "split");
  function compare(pairs, withIntervals = false) {
    const preference = preferenceRows(pairs);
    const ratings = pairs.filter(({ reference }) => reference);
    const perMethod = Object.fromEntries(methods.map((method) => {
      const matches = preference.filter((item) => item[method].prediction === item.reference.preference).length;
      const rawMatches = preference.filter((item) => {
        const totals = Object.fromEntries(sides.map((side) => [side, total(item[method].raw[side])]));
        return winner(totals) === item.reference.preference;
      }).length;
      const input = ratings.map((item) => ({ human: item.reference, judge: item[method] }));
      return [method, { agreement: proportion(matches, preference.length),
        rawAgreement: proportion(rawMatches, preference.length), raw: scoreStats(input, "raw", withIntervals),
        postCap: scoreStats(input, "scored", withIntervals) }];
    }));
    const delta = (items) => mean(items.map(({ reference, B, C }) =>
      Number(C.prediction === reference.preference) - Number(B.prediction === reference.preference)));
    return { pairCompletion: pairs.length, ...perMethod, pairedAgreementDifference: {
      value: delta(preference), ...(withIntervals && { bootstrap: bootstrap(preference, delta) }),
    } };
  }

  const primaryPairs = completedPairs([...ids], "AD");
  const comparisons = Object.fromEntries(orders.map((order) =>
    [order, compare(completedPairs([...ids], order), order === "AD")]));
  const detectionAgreement = (pairIds) => {
    const assessed = pairIds.flatMap((id) => {
      const detected = find(id, "A", "AD"), reference = human.pairs.get(id);
      return successful(detected) && reference && reference.preference !== "split"
        ? [detected.prediction === reference.preference] : [];
    });
    return proportion(assessed.filter(Boolean).length, assessed.length);
  };
  const byCategory = Object.fromEntries(categoryNames.map((category) => {
    const selected = dataset.pairs.filter((pair) => pair.category === category).map(({ id }) => id);
    const pairs = completedPairs(selected, "AD");
    const preference = preferenceRows(pairs);
    return [category, { expected: selected.length, matchedJudges: pairs.length,
      B: proportion(preference.filter((item) => item.B.prediction === item.reference.preference).length, preference.length),
      C: proportion(preference.filter((item) => item.C.prediction === item.reference.preference).length, preference.length) }];
  }));
  const reusableH1 = methods.map((method) => exportLegacyCandidates(dataset, rows, method));
  const legacy = records.length ? Object.fromEntries(methods.map((method, index) =>
    [method, analyzeHuman(legacyH1Records(imported), reusableH1[index]).H1])) : null;
  const rq2Ids = new Set(["AQ-01", "AQ-02", "AQ-03", "AQ-04", "AQ-06", "AQ-07", "AQ-08"]);
  const rq2Pairs = primaryPairs.filter(({ id }) => rq2Ids.has(id) && successful(find(id, "A", "AD")));
  return { dataset: dataset.version, digest: dataset.digest, human: {
    state: human.pairs.size ? "available_for_complete_pairs" : "pending",
    responses: records.length, participants: new Set(records.map(({ participantId }) => participantId)).size,
    fullyRatedPairs: human.pairs.size, incompletePairs: ids.size - human.pairs.size,
    consensus: countMap([...human.pairs.values()].map(({ preference }) => preference)), interRater: human.interRater,
  }, automated: summary, comparisons, detectionOnlyAgreement: detectionAgreement([...ids]),
  rq2: { ...compare(rq2Pairs), detectionOnlyAgreement: detectionAgreement(rq2Pairs.map(({ id }) => id)) },
  byCategory, legacyH1RubricMetrics: legacy };
}

export function exportLegacyCandidates(dataset, rows, method) {
  return dataset.pairs.map(({ id }, index) => {
    const candidate = rows.find((row) => row.pairId === id && row.order === "AD" &&
      row.repeat === 0 && !row.probe && row.method === method && successful(row));
    return { type: "case", language: "en", H1: { id: `H1-${101 + index}`,
      judge: candidate && { reviews: Object.fromEntries(sides.map((side) => [side, { ratings: candidate.scored[side] }])) } },
    H2: { id: `H2-${101 + index}` }, H4: { id: `H4-${101 + index}` } };
  });
}

async function main(log, output, responses, legacyPrefix) {
  if (!log || !output) throw new Error("Usage: analyze.mjs <full.jsonl> <summary.json> [responses.json|-] [legacy-candidates-prefix]");
  const dataset = await loadDataset();
  const [manifest, ...rows] = (await readFile(log, "utf8")).trim().split(/\r?\n/).map((line) => JSON.parse(line));
  if (manifest.type !== "manifest" || manifest.mode !== "full" || manifest.digest !== dataset.digest) {
    throw new Error("Use a full run log for the frozen primary pair dataset.");
  }
  const imported = responses && responses !== "-" ? JSON.parse(await readFile(responses, "utf8")) : null;
  if (imported && imported.digest !== dataset.digest) throw new Error("The imported response file has a different dataset digest.");
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(analyze(dataset, rows, imported), null, 2) + "\n");
  if (legacyPrefix) {
    for (const method of methods) await writeFile(`${legacyPrefix}-${method}.jsonl`,
      exportLegacyCandidates(dataset, rows, method).map((item) => JSON.stringify(item)).join("\n") + "\n");
  }
  console.log(`Saved analysis based on ${rows.length} model or detector records to ${output}.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main(...process.argv.slice(2));
}
