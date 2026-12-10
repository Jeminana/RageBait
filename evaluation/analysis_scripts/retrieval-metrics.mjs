export function scoreRetrieval(cases) {
  const average = (sum, count) => count ? sum / count : null;
  let recallSum = 0, recallCases = 0, checkedLinks = 0, supportingLinks = 0;
  for (const { relevantIds, retrievedIds, citations } of cases) {
    const relevant = new Set(relevantIds);
    const top = new Set(retrievedIds.slice(0, 5));
    if (relevant.size) {
      recallSum += [...relevant].filter((id) => top.has(id)).length / relevant.size;
      recallCases++;
    }
    for (const { verdict } of citations) {
      if (verdict !== "Supports" && verdict !== "Does not support") continue;
      checkedLinks++;
      if (verdict === "Supports") supportingLinks++;
    }
  }
  return {
    caseCount: cases.length, recallAt5: average(recallSum, recallCases), recallCases,
    citationCorrectness: average(supportingLinks, checkedLinks), supportingLinks, checkedLinks,
  };
}
