import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const dependency = process.env.RAGEBAIT_PLAYWRIGHT ?? (() => {
  try {
    return require.resolve("playwright-core");
  } catch (error) {
    if (error.code !== "MODULE_NOT_FOUND") throw error;
    return join(tmpdir(), "ragebait-browser-qa", "node_modules", "playwright-core");
  }
})();
const { chromium } = require(dependency);
const browser = await chromium.launch({
  executablePath: process.env.RAGEBAIT_CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
const source = process.env.RAGEBAIT_CAPTURE_URL ?? "http://127.0.0.1:5179/";
const output = fileURLToPath(new URL("../assets/screenshots/", import.meta.url));
const button = (name) => page.getByRole("button", { name, exact: true });
const shot = (name) => page.screenshot({ path: join(output, name + ".png"), animations: "disabled" });
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.setDefaultTimeout(10000);
const labels = {
  en: { start: "Start debate", send: "Send message", end: "End my turn" },
  ko: { text: "근무일을 줄이면 노동자가 더 충분히 쉴 수 있습니다." },
  ms: { text: "Minggu kerja yang lebih pendek memberi pekerja masa untuk berehat." },
};

async function setup(mode = "debater", language = "en") {
  await page.goto(source);
  await page.locator('select').first().selectOption(language);
  await page.locator(`[name=debateMode][value="${mode}"]`).check();
  await page.locator('[name=motion][value=workweek]').check();
}

async function start() {
  await page.locator('form.setup-grid button[type=submit]').click();
  await page.locator(".player-feed textarea").waitFor();
}

async function send(text) {
  const argument = page.locator("#argument").or(page.locator(".player-feed textarea")).first();
  await argument.fill(text);
  await argument.press("Enter");
  await page.locator(".player-feed article").first().waitFor();
}

async function endEnglishTurn() {
  if (await button("Decline").isVisible()) await button("Decline").click();
  await button(labels.en.end).click();
  await page.locator(".opponent-feed article").first().waitFor();
}

async function completeRound(final = false) {
  await page.clock.fastForward(61000);
  if (final) {
    await page.locator("#result-title").or(button("View results")).waitFor();
    if (await button("View results").isVisible()) await button("View results").click();
  } else {
    await page.getByText("Round complete", { exact: true }).waitFor();
  }
}

try {
  await page.clock.install();
  if (process.env.RAGEBAIT_QA_WALKTHROUGH === "1") {
    const korean = process.env.RAGEBAIT_KR_CAPTURE === "1";
    await page.goto(new URL(korean ? "../DEMO_WALKTHROUGH.html#ko" : "../DEMO_WALKTHROUGH.html", import.meta.url).href);
    const title = page.locator("#scene");
    assert.match(await title.innerText(), korean ? /주제·입장·상대/ : /Choose a motion/);
    await page.keyboard.press("ArrowRight");
    assert.match(await title.innerText(), korean ? /주장과 반론/ : /counterargument/);
    await button(korean ? "처음부터" : "Restart").click();
    await button(korean ? "자동 시연 시작" : "Start timed walkthrough").click();
    await page.clock.fastForward(58000);
    assert.match(await title.innerText(), korean ? /논리적 오류/ : /unsupported leap/);
    await page.clock.fastForward(93000);
    assert.match(await title.innerText(), korean ? /이해/ : /Understand/);
    assert.equal(await page.locator("#time").innerText(), "2:30 / 2:30");
    assert.deepEqual(errors, []);
    console.log("Offline file walkthrough, manual controls and 2:30 autoplay verified.");
  } else if (process.env.RAGEBAIT_LIVE_CAPTURE === "1") {
    page.setDefaultTimeout(50000);
    await setup("keyboard_warrior");
    await page.getByText("Engine", { exact: true }).locator("..").locator("select").selectOption("hybrid");
    await page.locator('input[name=side][value=disagree]').check();
    const generation = page.waitForResponse((response) => new URL(response.url()).pathname === "/api/ragebait/opponent");
    await page.locator('form.setup-grid button[type=submit]').click();
    const reply = page.locator(".opponent-feed article").first();
    await reply.waitFor();
    const response = await generation;
    const report = await response.json();
    assert.equal(report.event?.outcome, "generated");
    assert.equal(await reply.getByText("Scripted fallback").count(), 0);
    await shot("14-live-hybrid");
    console.log("Captured an English Qwen3 Hybrid response without scripted fallback.");
  } else if (process.env.RAGEBAIT_KR_CAPTURE === "1") {
    await setup("debater", "ko");
    await shot("15-ko-setup");
    await start();
    for (let round = 1; round <= 5; round++) {
      if (round > 1) await button(`${round}라운드로 계속`).click();
      if (round === 1) {
        await send("휴일을 나누어 쓰면 운영 시간을 유지하면서 직원의 휴식 시간을 늘릴 수 있습니다.");
      } else {
        await page.locator(".samples summary").click();
        await button(round === 2 ? "논리 오류 예시" : "강한 반론").click();
        await page.locator("#argument").press("Enter");
      }
      const decline = page.locator(".permission-actions .text-button");
      if (await decline.isVisible()) await decline.click();
      await page.locator(".argument-actions .secondary").click();
      await page.locator(".opponent-feed article").first().waitFor();
      if (round === 1) await shot("16-ko-exchange");
      await page.clock.fastForward(61000);
      if (round < 5) await page.getByText("라운드 완료", { exact: true }).waitFor();
    }
    await page.locator("#result-title").or(button("결과 보기")).waitFor();
    if (await button("결과 보기").isVisible()) await button("결과 보기").click();
    await page.locator("#result-title").waitFor();
    assert.equal(await page.locator(".result-round").count(), 5);
    await shot("17-ko-results");
    const roundTwo = page.locator(".result-round").nth(1);
    if (!(await roundTwo.getAttribute("open"))) await roundTwo.locator("summary").first().click();
    const challenge = roundTwo.getByText("이의 인정", { exact: true });
    await challenge.waitFor();
    await challenge.evaluate((element) => {
      const target = element.getBoundingClientRect().top + window.scrollY;
      window.scrollTo(0, target - 500);
    });
    await shot("18-ko-challenge");
    assert.deepEqual(errors, []);
    console.log("Captured Korean setup, debate, five-round result and confirmed fallacy challenge.");
  } else {
  await setup();
  await shot("01-welcome");
  await page.locator(".motion-panel").scrollIntoViewIfNeeded();
  await shot("02-topic-position");
  await page.locator(".debate-mode-list").scrollIntoViewIfNeeded();
  await shot("03-opponent-selection");
  await start();
  await shot("04-arena");
  await send("A four-day workweek can give workers more time to recover if employers stagger their days off to keep services open.");
  await endEnglishTurn();
  await shot("05-debater-exchange");
  await completeRound();
  for (let round = 2; round <= 5; round++) {
    await button(`Continue to Round ${round}`).click();
    const argument = page.locator(".player-feed textarea").first();
    await argument.waitFor();
    if (round === 2) {
      await page.locator(".samples summary").click();
      await button("Fallacy example").click();
      await argument.press("Enter");
    } else {
      await page.locator(".samples summary").click();
      await button("Strong rebuttal").click();
      await argument.press("Enter");
    }
    await endEnglishTurn();
    if (round === 2) await shot("06-fallacy-exchange");
    await completeRound(round === 5);
  }
  await page.locator("#result-title").waitFor();
  assert.equal(await page.locator(".result-round").count(), 5);
  await shot("07-results");
  const roundTwo = page.locator(".result-round").nth(1);
  if (!(await roundTwo.getAttribute("open"))) await roundTwo.locator("summary").first().click();
  const challenge = roundTwo.getByText("Challenge confirmed", { exact: true });
  await challenge.waitFor();
  await challenge.evaluate((element) => element.scrollIntoView({ block: "start" }));
  await shot("08-validated-fallacy");
  const ratings = roundTwo.locator(".ratings").first();
  await ratings.scrollIntoViewIfNeeded();
  await shot("09-rubric-feedback");

  for (const [mode, name] of [["keyboard_warrior", "10-keyboard-warrior"], ["scholar", "11-scholar-citation"]]) {
    await setup(mode);
    await start();
    await send("The four-day workweek should be the default if employers can keep services open.");
    await endEnglishTurn();
    if (mode === "scholar") {
      await page.locator(".opponent-feed details summary").first().click();
      await page.locator(".opponent-feed a").first().waitFor();
      await page.locator(".opponent-feed .transcript").evaluate((pane) => { pane.scrollTop = pane.scrollHeight; });
    }
    await shot(name);
  }

  for (const [lang, filename] of [["ko", "12-korean"], ["ms", "13-malay"]]) {
    await setup("debater", lang);
    await start();
    await send(labels[lang].text);
    const decline = page.locator(".permission-actions .text-button");
    if (await decline.isVisible()) await decline.click();
    await page.locator(".argument-actions .secondary").click();
    await page.locator(".opponent-feed article").first().waitFor();
    await shot(filename);
  }
  assert.deepEqual(errors, []);
  console.log("Captured 13 fixture screenshots. Verified five completed rounds, challenge feedback and Scholar citation.");
  }
} finally {
  await browser.close();
}
