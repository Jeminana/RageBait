import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { rubric } from "../../src/game.ts";
import { setupSources } from "../../src/retrieval.ts";
import { loadDataset } from "./experiment.mjs";

export const plans = [3, 6, 9, 15];
export const scoreFields = ["a", "b"].flatMap((label) => rubric.map((criterion) => `${label}_${criterion.toLowerCase()}`));
export const columns = ["participant_id", "pair_id", "display_order", "consent", ...scoreFields, "stronger", "explanation"];
const codesFor = (count) => Array.from({ length: count }, (_, slot) =>
  `P-${count.toString(16).toUpperCase().padStart(2, "0")}${(slot + 1).toString(16).toUpperCase().padStart(6, "0")}`);
const esc = (value) => String(value).replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
export const encodeCsv = (rows) => rows.map((row) => row.map((value) =>
  `"${String(value ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n") + "\r\n";

export function allocation(pairs, count) {
  if (!plans.includes(count)) throw new Error("Choose the 3, 6, 9, or 15 reviewer plan.");
  const codes = codesFor(count);
  const packets = new Map(codes.map((code) => [code, []]));
  pairs.forEach((pair, index) => {
    for (let rater = 0; rater < 3; rater++) {
      const participantId = codes[(index + rater * (count / 3)) % count];
      packets.get(participantId).push({ pair, order: (index + rater) % 2 ? "DA" : "AD" });
    }
  });
  return packets;
}

const details = (pair, order) => {
  const orderSides = order === "AD" ? ["agree", "disagree"] : ["disagree", "agree"];
  const sourceList = setupSources(pair.catalog ?? "argument_quality");
  return `<h3>${esc(pair.motion)}</h3>
    ${pair.context ? `<p>${esc(pair.context)}</p>` : ""}
    ${pair.history ? `<p><strong>Earlier Agree</strong> ${esc(pair.history.agree)}</p>
      <p><strong>Earlier Disagree</strong> ${esc(pair.history.disagree)}</p>` : ""}
    ${sourceList.map(({ title, excerpt }) => `<p><strong>Reference excerpt · ${esc(title)}</strong> ${esc(excerpt)}</p>`).join("")}
    <div class="arguments">${orderSides.map((side, index) => `<div>
      <h4>${index ? "B" : "A"} · ${side === "agree" ? "Agree (speaks first)" : "Disagree (replies)"}</h4>
      <p>${esc(pair[side])}</p></div>`).join("")}</div>`;
};

const pairForm = ({ pair, order }) => `<fieldset data-pair="${esc(pair.id)}" data-order="${order}">
  <legend>${esc(pair.id)}</legend>${details(pair, order)}
  <table><thead><tr><th>Criterion</th><th>A</th><th>B</th></tr></thead><tbody>
  ${rubric.map((criterion) => `<tr><th scope="row">${criterion}</th>${["a", "b"].map((letter) =>
    `<td><select required name="${letter}_${criterion.toLowerCase()}" aria-label="${letter.toUpperCase()} ${criterion}">
     <option value="">Choose</option>${[1, 2, 3, 4, 5].map((n) => `<option>${n}</option>`).join("")}</select></td>`).join("")}</tr>`).join("")}
  </tbody></table>
  <label>Stronger argument <select name="stronger" required>
    <option value="">Choose</option><option>A</option><option>B</option><option>Equal</option></select></label>
  <label>Brief reason <textarea name="explanation" rows="2" maxlength="1000" required></textarea></label>
 </fieldset>`;

export function renderPacket(participantId, assignments, practice, instructions) {
  const instructionHtml = instructions.split(/\r?\n/).slice(1).filter(Boolean).map((line) => {
    const format = (text) => esc(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    return line.startsWith("## ") ? `<h2>${format(line.slice(3))}</h2>`
      : `<p>${format(line.replace(/^- /, ""))}</p>`;
  }).join("\n");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>RageBait argument rating · ${esc(participantId)}</title>
  <style>
  body{font:17px/1.5 system-ui,sans-serif;margin:2rem auto;padding:0 1rem;max-width:56rem;color:#242129;background:#fff}
  h1,h2,h3,h4{line-height:1.2}fieldset,article{margin:1.5rem 0;padding:1rem;border:1px solid #a5a0ac;border-radius:.5rem}
  legend{font-weight:700}.arguments{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr));gap:1rem}
  .arguments>div{padding:.5rem 1rem;background:#f3f0f6;border-radius:.5rem}table{border-collapse:collapse;margin:1rem 0}
  th,td{text-align:left;padding:.3rem .5rem}label{display:block;margin:.5rem 0}textarea{display:block;width:100%;box-sizing:border-box}
  button,select,textarea{font:inherit}button{padding:.5rem;margin:1rem 0}input:focus-visible,select:focus-visible,textarea:focus-visible,button:focus-visible{outline:3px solid #273c87}
  </style><body>
  <h1>Rate two debate arguments</h1>
  <p>Participant code <strong>${esc(participantId)}</strong> · ${assignments.length} assigned pairs</p>
  ${instructionHtml}
  <article><h2>Practice · do not submit</h2>${details(practice, "AD")}
    <p>Try the five ratings and choose which argument you would defend as stronger. There is no submitted answer for this example.</p>
  </article>
  <form id="responses">
  <label><input type="checkbox" id="consent" required> I read the information above and agree to submit my coded responses.</label>
  ${assignments.map(pairForm).join("\n")}
  <button type="submit">Download responses as CSV</button><p id="message" role="status"></p></form>
  <script>
  const form = document.getElementById("responses");
  const columns = ${JSON.stringify(columns)};
  const participant = ${JSON.stringify(participantId)};
  const csv = ${encodeCsv.toString()};
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const rows = Array.from(form.querySelectorAll("fieldset")).map(fieldset => {
      const fixed = [participant, fieldset.dataset.pair, fieldset.dataset.order, "yes"];
      return fixed.concat(columns.slice(4).map(name => fieldset.querySelector('[name="' + name + '"]').value.trim()));
    });
    if (rows.some(row => !row.at(-1))) {
      document.getElementById("message").textContent = "Please write a brief reason for every pair.";
      return;
    }
    const url = URL.createObjectURL(new Blob([csv([columns, ...rows])], {type:"text/csv;charset=utf-8"}));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = participant + "-responses.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    document.getElementById("message").textContent = "CSV downloaded. Return that file privately to the organizer.";
  });
  </script></body></html>\n`;
}

export async function buildMaterials(output) {
  const [{ pairs }, { pairs: practice }, instructions] = await Promise.all([
    loadDataset(), loadDataset(true), readFile(new URL("instructions.md", import.meta.url), "utf8"),
  ]);
  await mkdir(output, { recursive: true });
  await writeFile(join(output, "response-template.csv"), encodeCsv([columns]));
  for (const count of plans) {
    const folder = join(output, `plan-${count}`);
    await mkdir(folder, { recursive: true });
    const roster = [["participant_id", "pair_id", "display_order", "file_to_distribute"]];
    for (const [participantId, assignments] of allocation(pairs, count)) {
      const packet = `${participantId}.html`;
      for (const { pair, order } of assignments) roster.push([participantId, pair.id, order, packet]);
      await writeFile(join(folder, packet), renderPacket(participantId, assignments, practice[0], instructions));
      await writeFile(join(folder, `${participantId}-template.csv`), encodeCsv([columns, ...assignments.map(({ pair, order }) =>
        [participantId, pair.id, order, ...Array(columns.length - 3).fill("")])]));
    }
    await writeFile(join(folder, "organizer-roster.csv"), encodeCsv(roster));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await buildMaterials(process.argv[2] ?? "evaluation/argument-quality/participant-materials");
}
