const divide = (numerator, denominator) => denominator ? numerator / denominator : null;
const average = (values) => {
  const available = values.filter((value) => value !== null);
  return divide(available.reduce((sum, value) => sum + value, 0), available.length);
};
const prf = (truePositive, predicted, actual) => ({
  precision: divide(truePositive, predicted),
  recall: divide(truePositive, actual),
  f1: divide(2 * truePositive, predicted + actual),
});

function classification(cases, expected, predicted) {
  const pairs = cases.map((entry) => [expected(entry), predicted(entry)]).filter(([, value]) => value !== null);
  const labels = [...new Set(pairs.flat())].sort();
  const confusion = Object.fromEntries(labels.map((truth) => [truth,
    Object.fromEntries(labels.map((guess) => [guess, pairs.filter(([a, p]) => a === truth && p === guess).length])),
  ]));
  const byLabel = Object.fromEntries(labels.map((label) => {
    const actual = pairs.filter(([truth]) => truth === label).length;
    const countPredicted = pairs.filter(([, guess]) => guess === label).length;
    return [label, { support: actual, ...prf(confusion[label][label], countPredicted, actual) }];
  }));
  return {
    count: cases.length, scored: pairs.length, missing: cases.length - pairs.length,
    accuracy: divide(pairs.filter(([truth, guess]) => truth === guess).length, pairs.length),
    macroF1: average(labels.map((label) => byLabel[label].f1)), byLabel, confusion,
  };
}

const location = (span) => `${span.start}:${span.end}`;
function mining(cases) {
  const scored = cases.filter(({ output }) => output.analysis.mining.value !== null);
  const pairs = scored.map(({ text, gold, output }) => {
    const goldSpan = (quote) => {
      const start = text.indexOf(quote);
      if (start < 0 || text.indexOf(quote, start + 1) >= 0) throw new Error(`Gold span must be exact and unique: ${quote}`);
      return { start, end: start + quote.length };
    };
    const actual = {
      claim: gold.claim ? [goldSpan(gold.claim)] : [],
      reasons: gold.reasons.map(goldSpan),
      evidence: gold.evidence.map(goldSpan),
    };
    const { claim, reasons, evidence } = output.analysis.mining.value;
    return { actual, predicted: { claim: claim ? [claim] : [], reasons, evidence } };
  });
  const fields = ["claim", "reasons", "evidence"];
  const counts = (field) => pairs.map(({ actual, predicted }) => {
    const expected = new Set(actual[field].map(location));
    const found = new Set(predicted[field].map(location));
    const matched = [...found].filter((id) => expected.has(id)).length;
    return { matched, predicted: found.size, actual: expected.size };
  });
  const perField = fields.map((field) => [field, counts(field)]);
  const sum = (entries) => prf(
    entries.reduce((total, { matched }) => total + matched, 0),
    entries.reduce((total, { predicted }) => total + predicted, 0),
    entries.reduce((total, { actual }) => total + actual, 0),
  );
  const exact = ({ matched, actual, predicted }) => matched === actual && matched === predicted;
  return {
    count: cases.length, scored: scored.length, missing: cases.length - scored.length,
    exactMatch: divide(pairs.filter((_, index) => perField.every(([, entries]) => exact(entries[index]))).length, pairs.length),
    spans: sum(perField.flatMap(([, entries]) => entries)),
    byField: Object.fromEntries(perField.map(([field, entries]) => [field, {
      ...sum(entries), exactMatch: divide(entries.filter(exact).length, entries.length),
    }])),
  };
}

export function scoreNlp(cases) {
  const sourceCounts = {};
  for (const { output } of cases) {
    for (const { source } of Object.values(output.analysis)) {
      sourceCounts[source] = (sourceCounts[source] ?? 0) + 1;
    }
  }
  return {
    E1: classification(cases, ({ gold }) => gold.fallacy, ({ output }) => output.analysis.fallacy.value?.label ?? null),
    E2: classification(cases, ({ gold }) => gold.consistency, ({ output }) => output.analysis.consistency.value?.label ?? null),
    E3: classification(cases, ({ gold }) => gold.relevance, ({ output }) => output.analysis.relevance.value?.label ?? null),
    E4: mining(cases),
    sourceCounts,
  };
}
