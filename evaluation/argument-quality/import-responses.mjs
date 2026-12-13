import { mkdir, readFile, readdir, stat, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { loadDataset } from "./experiment.mjs";
import { allocation, columns, scoreFields } from "./materials.mjs";

export function parseCsv(text) {
  const input = text.replace(/^\uFEFF/, "");
  const rows = [];
  let row = [], field = "", quoted = false, closed = false;
  const pushField = () => {
    row.push(field);
    field = "";
    closed = false;
  };
  const pushRow = () => {
    pushField();
    if (row.some((value) => value.trim())) rows.push(row);
    row = [];
  };
  for (let i = 0; i < input.length; i++) {
    const character = input[i];
    if (quoted) {
      if (character === '"' && input[i + 1] === '"') { field += '"'; i++; }
      else if (character === '"') { quoted = false; closed = true; }
      else field += character;
    } else if (character === ",") pushField();
    else if (character === "\r" || character === "\n") {
      pushRow();
      if (character === "\r" && input[i + 1] === "\n") i++;
    } else if (character === '"' && !field && !closed) quoted = true;
    else if (closed || character === '"') throw new Error("Invalid CSV quoting.");
    else field += character;
  }
  if (quoted) throw new Error("Unterminated CSV field.");
  if (row.length || field || closed) pushRow();
  return rows;
}

export function importResponses(dataset, count, files) {
  const plan = allocation(dataset.pairs, count);
  const seen = new Set();
  const records = [];
  let unconsented = 0;
  for (const { name, contents } of files) {
    const [header, ...rows] = parseCsv(contents);
    if (header?.join(",") !== columns.join(",")) throw new Error(`Unexpected column header in ${name}.`);
    for (const [index, fields] of rows.entries()) {
      const rowError = (message) => new Error(`${name}, data row ${index + 1}: ${message}`);
      if (fields.length !== columns.length) throw rowError("incorrect number of columns");
      const [participantId, pairId, order, consent, ...answers] = fields.map((value) => value.trim());
      if (consent.toLowerCase() !== "yes") {
        if (consent && consent.toLowerCase() !== "no") throw rowError("consent must be yes, no, or empty");
        unconsented++;
        continue;
      }
      const assigned = plan.get(participantId)?.find(({ pair }) => pair.id === pairId);
      if (!assigned || assigned.order !== order) throw rowError("code, pair or order does not match the selected roster");
      const key = `${participantId}/${pairId}`;
      if (seen.has(key)) throw rowError("duplicate reviewer response for this pair");
      seen.add(key);
      const [choice, explanation] = answers.slice(scoreFields.length);
      if (!["A", "B", "Equal"].includes(choice) || !explanation || explanation.length > 1000) {
        throw rowError("provide A, B or Equal, and a 1–1000 character explanation");
      }
      const scores = answers.slice(0, scoreFields.length);
      if (!scores.every((value) => /^[1-5]$/.test(value))) throw rowError("all ten rubric scores must be integers from 1 to 5");
      const first = order === "AD" ? "agree" : "disagree";
      const second = first === "agree" ? "disagree" : "agree";
      const ratings = {};
      for (const [offset, side] of [first, second].entries()) {
        ratings[side] = Object.fromEntries(scoreFields.slice(0, 5).map((label, i) =>
          [label.slice(2), Number(scores[offset * 5 + i])]));
      }
      const stronger = choice === "Equal" ? "tie" : choice === "A" ? first : second;
      records.push({ participantId, pairId, order, stronger, ratings, explanation });
    }
  }
  return { dataset: dataset.version, digest: dataset.digest, plan: count, consentVersion: "aq-consent-1",
    unconsented, records };
}

export function legacyH1Records(imported) {
  return imported.records.map(({ participantId, pairId, ratings }) => ({
    consented: true, consentVersion: imported.consentVersion, participantId, study: "H1",
    itemId: `H1-${100 + Number(pairId.slice(3))}`, answers: ratings,
  }));
}

async function importCommand(count, input, output, legacyOutput) {
  if (!count || !input || !output) throw new Error("Usage: import-responses.mjs <plan-size> <csv-or-folder> <output.json> [legacy-h1-output.json]");
  const names = (await stat(input)).isDirectory()
    ? (await readdir(input)).filter((name) => name.toLowerCase().endsWith(".csv")).sort().map((name) => join(input, name))
    : [input];
  if (!names.length) throw new Error("No CSV responses were found.");
  const files = await Promise.all(names.map(async (name) => ({ name, contents: await readFile(name, "utf8") })));
  const result = importResponses(await loadDataset(), Number(count), files);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(result, null, 2) + "\n", { flag: "wx" });
  if (legacyOutput) {
    await writeFile(legacyOutput, JSON.stringify(legacyH1Records(result), null, 2) + "\n", { flag: "wx" });
  }
  console.log(`Imported ${result.records.length} consented responses; skipped ${result.unconsented} rows without consent.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await importCommand(...process.argv.slice(2));
}
