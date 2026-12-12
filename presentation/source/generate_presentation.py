"""Build the RageBait final deck from repository evidence and captured assets."""

import json
import re
import shutil

from pptx.enum.shapes import MSO_SHAPE

from playtest import playtest_evidence, playtest_priorities
from layout import BASE, BG, PANEL, TEXT, MUTED, RED, BLUE, PURPLE, TEAL, GOLD, LINE, DEEP, Deck

ROOT = BASE.parent
RESULTS = ROOT / "evaluation" / "results"
SETUP = (420, 17, 1500, 1067)
ARENA = (421, 104, 1499, 925)


def read_report(name):
    return json.loads((RESULTS / name).read_text(encoding="utf-8"))


def prepare_assets():
    for folder in ("assets/portraits", "assets/screenshots", "previews"):
        (BASE / folder).mkdir(parents=True, exist_ok=True)
    for path in (ROOT / "src" / "portraits").glob("*.webp"):
        shutil.copy2(path, BASE / "assets" / "portraits" / path.name)


def flow(d, labels, x, y, width, colors=None):
    gap = 39
    cell = (width - gap * (len(labels) - 1)) // len(labels)
    for index, label in enumerate(labels):
        left = x + index * (cell + gap)
        ink = colors[index] if colors else TEXT
        d.rect(left, y, cell, 62, PANEL, rounded=True)
        d.text(left + 7, y + 17, cell - 14, label, 21, ink, True, "center", max_h=44)
        if index:
            d.line(left - gap + 6, y + 31, left - 7, y + 31, MUTED, 2, True)


def section(d, x, y, w, title, body, ink=TEXT):
    d.text(x, y, w, title, 27, ink, True)
    d.text(x, y + 43, w, body, 23, MUTED)


def main_slides(d, component, candidates, modes):
    d.slide("RageBait", foot="NLP final project  •  Hanyang ERICA")
    d.rect(69, 72, 1462, 640, DEEP, LINE)
    d.rect(70, 72, 1460, 6, RED)
    d.portrait("player", 87, 110, 435, 538)
    d.portrait("debater", 1078, 110, 435, 538)
    d.rect(504, 170, 592, 418, BG, LINE)
    d.text(526, 200, 548, "AN NLP-POWERED COMPETITIVE DEBATE GAME", 18, RED, True, "center")
    d.text(515, 253, 570, "RageBait", 115, TEXT, True, "center")
    d.line(598, 400, 1002, 400, RED, 3)
    d.text(532, 436, 536, "Where Arguments\nBecome Gameplay.", 43, TEXT, True, "center")
    d.text(92, 660, 390, "PLAYER / AGREE", 19, BLUE, True)
    d.text(1110, 660, 390, "DEBATER / DISAGREE", 19, RED, True, "right")
    d.text(70, 748, 1460, "Najmi  •  Hanyang ERICA  •  [Department]", 26, TEXT)

    d.slide("Why not turn arguments into a game?", "MOTIVATION & PURPOSE", foot="Product objective  •  Competitive entertainment")
    d.rect(68, 225, 560, 162, PANEL, LINE)
    d.rect(68, 435, 560, 162, PANEL, LINE)
    section(d, 99, 252, 499, "Social media", "Unstructured discussion and social interaction.", BLUE)
    section(d, 99, 462, 499, "Conventional AI chatbots", "Accessible, conversation-oriented interaction.", PURPLE)
    d.line(628, 305, 716, 305, BLUE, 3)
    d.line(628, 516, 716, 516, PURPLE, 3)
    d.line(716, 305, 716, 516, MUTED, 3)
    d.line(716, 409, 800, 409, RED, 3, True)
    d.rect(800, 225, 733, 372, "2C1D27", RED)
    d.text(842, 261, 649, "RageBait", 69, TEXT, True)
    d.text(844, 361, 646, "Discussion + competitive gameplay", 32, RED, True)
    d.text(844, 442, 625, "Take a side, trade arguments, and win a structured match.", 33)
    d.rect(68, 662, 1465, 104, DEEP)
    d.text(93, 682, 1375, "A place to practise reasoning and argumentation", 29, TEXT, True)
    d.text(93, 725, 1375, "Educational improvement remains a research question.", 22, MUTED)

    d.slide("From a motion to a winner", "PRODUCT OVERVIEW & SCENARIOS", foot="Current public match  •  Screenshots from the scripted fixture")
    flow(d, ["Choose topic", "Choose side", "Choose opponent", "Five rounds", "Final score", "Winner"], 70, 191, 1460,
         [TEXT, TEXT, TEXT, RED, TEAL, GOLD])
    d.screenshot("02-topic-position", 70, 286, 533, 481, (423, 119, 1500, 1077))
    d.screenshot("07-results", 624, 286, 456, 481, (469, 94, 1451, 1075))
    d.text(71, 780, 530, "SETUP  /  Motion, side and opponent", 18, MUTED, True)
    d.text(625, 780, 454, "RESULTS  /  Winner and round reviews", 18, MUTED, True)
    for index, (category, motion) in enumerate([
        ("CASUAL · CUSTOM", "Pineapple on pizza"), ("SOCIAL · PRESET", "Four-day workweek"),
        ("ACADEMIC · CUSTOM", "AI in education")
    ]):
        y = 290 + 136 * index
        d.line(1112, y, 1530, y)
        d.text(1113, y + 16, 417, category, 18, RED, True)
        d.text(1113, y + 49, 417, motion, 32, TEXT, True)
    d.text(1113, 704, 418, "English · Korean · Malay", 27, TEXT, True)
    d.text(1113, 751, 418, "Custom motions use the local model.", 20, MUTED)

    d.slide("Choose your opponent", "OPPONENT DESIGN", foot="Source  •  src/debate-modes.ts  •  Policies describe intended behavior")
    characters = [
        ("keyboard-warrior", "Keyboard Warrior", "Provocative and sarcastic", "Competitive rhetoric", "Evidence optional", "Occasional deliberate fallacies", RED),
        ("debater", "Debater", "Firm and persuasive", "Targets claims and assumptions", "Evidence encouraged", "Aims to avoid fallacies", PURPLE),
        ("scholar", "Scholar", "Calm and analytical", "Rigorous, evidence-led reasoning", "Evidence required for facts", "Aims to avoid fallacies", TEAL),
    ]
    for index, (asset, name, tone, tactic, evidence, fallacy, ink) in enumerate(characters):
        x = 69 + 493 * index
        d.rect(x, 204, 473, 595, DEEP, LINE)
        d.portrait(asset, x + 12, 218, 449, 325)
        d.rect(x, 544, 473, 4, ink)
        d.text(x + 23, 572, 427, name, 37, TEXT, True)
        d.text(x + 23, 631, 427, tone, 24, ink, True)
        d.text(x + 23, 673, 427, "\n".join([tactic, evidence, fallacy]), 24, MUTED)

    d.slide("Enter the Arena.", foot="Current public match  •  Scripted fixture demonstration  •  Offline walkthrough in appendix A12–A15")
    d.text(70, 107, 530, "PRODUCT DEMONSTRATION  /  2:30", 21, RED, True)
    d.text(68, 155, 528, "Enter\nthe Arena.", 106, TEXT, True)
    d.line(71, 442, 547, 442, RED, 3)
    for i, (name, ink) in enumerate([("Argument", BLUE), ("Counterargument", PURPLE), ("Evaluation", TEAL)]):
        d.text(76, 477 + i * 73, 483, name, 36, ink, True)
        if i < 2:
            d.line(96, 525 + i * 73, 96, 546 + i * 73, MUTED, 2, True)
    d.screenshot("05-debater-exchange", 608, 113, 924, 692, ARENA)

    d.slide("System architecture", "THE NLP PIPELINE", "Separate model paths generate replies and judge exchanges.",
            foot="Source  •  src/opponent.ts  •  src/model-judge.ts  •  src/game.ts  •  server/opponent.mjs")
    d.node(70, 276, 316, 90, "Player input", "Argument in the arena")
    d.node(70, 422, 316, 90, "Debate state", "Motion, history, side")
    d.node(70, 568, 316, 89, "Policy & sources", "Opponent mode, retrieval")
    d.node(470, 257, 347, 102, "1  Analyze argument", "Rules + optional local fallback", BLUE)
    d.node(470, 422, 347, 107, "2  Generate reply", "Local Qwen3 opponent", PURPLE)
    d.node(917, 422, 298, 107, "Validate reply", "Schema, stance, citations", PURPLE)
    d.node(917, 570, 298, 91, "Debate exchange", "Both sides + context")
    d.node(470, 701, 347, 98, "3  Evaluate exchange", "Separate Qwen3 judge call", TEAL)
    d.node(917, 701, 298, 98, "Validate judgment", "Schema, scores, quotes", TEAL)
    d.node(1283, 701, 245, 98, "Game engine", "Scores and winner", GOLD)
    d.line(386, 320, 470, 320, BLUE, 2, True)
    d.line(644, 359, 644, 422, BLUE, 2, True)
    d.line(386, 466, 470, 466, PURPLE, 2, True)
    d.line(386, 611, 430, 611, PURPLE, 2)
    d.line(430, 611, 430, 499, PURPLE, 2)
    d.line(430, 499, 470, 499, PURPLE, 2, True)
    d.line(817, 476, 917, 476, PURPLE, 2, True)
    d.line(1066, 529, 1066, 570, PURPLE, 2, True)
    d.line(917, 614, 644, 614, TEAL, 2)
    d.line(644, 614, 644, 701, TEAL, 2, True)
    d.line(817, 750, 917, 750, TEAL, 2, True)
    d.line(1215, 750, 1283, 750, GOLD, 2, True)
    d.text(660, 377, 159, "Hybrid only", 16, BLUE, True)
    d.text(1227, 593, 301, "Judge builds its own source context.", 21, MUTED)

    d.slide("Understanding the argument", "NLP CONTRIBUTION 1  /  STRUCTURED ANALYSIS", accent=BLUE,
            foot="Source  •  nlp-fixture-test.json, ANN-005  •  docs/ARGUMENT_ANALYSIS.md")
    d.rect(69, 194, 750, 394, PANEL)
    d.text(93, 219, 699, "ACTUAL ANALYZER OUTPUT  /  ANN-005", 20, BLUE, True)
    for i, (label, value, ink) in enumerate([
        ("CLAIM", "A tool library could save households money", BLUE),
        ("SUPPORTING REASON", "A drill used only once can be borrowed instead of bought.", GOLD),
        ("EVIDENCE SPAN", "None extracted  ·  []", TEAL),
    ]):
        y = 271 + 94 * i
        d.rect(93, y, 4, 64, ink)
        d.text(111, y, 680, label, 16, ink, True)
        d.text(111, y + 26, 675, value, 26, TEXT)
    d.text(868, 211, 657, "Five analysis modules", 33, TEXT, True)
    for i, (name, method) in enumerate([
        ("Argument mining", "Linguistic patterns and exact spans"),
        ("Fallacy detection", "Pattern-based candidate labels"),
        ("Relevance detection", "Token overlap with motion and reply target"),
        ("Consistency detection", "Lexical match with prior same-side claim"),
        ("Claim type", "Phrasing and evidence cues"),
    ]):
        y = 267 + i * 63
        d.line(869, y, 1530, y)
        d.text(872, y + 7, 650, name, 22, BLUE, True)
        d.text(872, y + 32, 650, method, 20, MUTED)
    flow(d, ["Natural language", "Rule-based NLP", "Structured output"], 70, 644, 1458, [TEXT, BLUE, BLUE])
    d.text(72, 740, 1454, "Unavailable or invalid module output → optional local LLM fallback → validated fields", 25, BLUE, True)

    d.slide("Generating the opposing argument", "NLP CONTRIBUTION 2  /  CONTEXT-AWARE GENERATION", accent=PURPLE,
            foot="Source  •  src/opponent.ts  •  model-candidates-1-summary.json  •  docs/LOCAL_OPPONENT.md")
    d.rect(70, 194, 1458, 73, DEEP, LINE)
    d.text(90, 211, 1418, "Shared input  ·  Latest argument + debate context + mode policy", 29, TEXT, True, "center")
    for i, (name, chain, ink) in enumerate([
        ("LLM-only baseline", "Local Qwen3\n↓\nCounterargument", MUTED),
        ("Hybrid approach", "Structured analysis → Local Qwen3\n↓\nCounterargument", PURPLE),
    ]):
        x = 70 + i * 743
        d.rect(x, 303, 715, 195, PANEL, LINE)
        d.text(x + 25, 318, 665, name, 31, ink, True, "center")
        d.text(x + 25, 372, 665, chain, 27, TEXT, True, "center")
    d.line(420, 267, 420, 303, MUTED, 2, True)
    d.line(1166, 267, 1166, 303, PURPLE, 2, True)
    d.text(71, 515, 1457, "Matched comparison  ·  Retrieval off in both arms, same checkpoint and decoding", 25, GOLD, True)
    d.rect(70, 569, 715, 222, DEEP)
    section(d, 94, 592, 666, "Retrieval in gameplay", "Mode policy can supply curated sources and Wikipedia excerpts. Valid links connect an exact claim with an exact source quote.", PURPLE)
    d.rect(813, 569, 715, 222, DEEP)
    section(d, 838, 592, 663, "Target the premise  ·  illustrative", "Player: Staggered days off protect coverage.\nOpponent: Who covers peak shifts when several workers are off?", PURPLE)

    d.slide("What makes a good argument?", "THE SCORING RUBRIC", "Motion  /  University attendance should be optional.", accent=TEAL,
            foot="Source  •  H1 questionnaire and model judge rubric  •  Text examples are illustrative")
    for i, (name, quote, why, ink) in enumerate([
        ("Weak argument", "“Only stupid people support compulsory attendance. Everyone knows it’s useless.”", "Personal attack · unsupported generalization", RED),
        ("Stronger argument", "“Attendance should be optional because students learn differently. Universities could assess learning through assignments and examinations instead.”", "Clear claim · reason · proposed alternative", TEAL),
    ]):
        x = 69 + i * 741
        d.rect(x, 244, 716, 269, PANEL, LINE)
        d.text(x + 25, 265, 666, name, 29, ink, True)
        d.text(x + 25, 322, 666, quote, 29, TEXT, max_h=149)
        d.text(x + 25, 473, 666, why, 20, ink, True)
    for i, label in enumerate(["Logic", "Counterargument", "Relevance", "Consistency", "Support"]):
        x = 69 + i * 295
        d.rect(x, 558, 279, 119, DEEP)
        d.rect(x, 558, 279, 4, TEAL)
        d.text(x + 12, 580, 255, label, 23, TEXT, True, "center")
        d.text(x + 12, 620, 255, "1–5", 32, TEAL, True, "center")
    d.text(69, 708, 1454, "25 points maximum per side, per round", 31, TEAL, True)
    d.text(69, 759, 1454, "Factual → verifiable sources   •   Subjective → coherent reasons   •   Hypothetical → assumptions   •   Mixed → assess each part", 22, MUTED)

    d.slide("How does the AI judge work?", "NLP CONTRIBUTION 3  /  AUTOMATED EVALUATION", accent=TEAL,
            foot="Source  •  src/model-judge.ts and src/game.ts  •  The challenge below is illustrative")
    flow(d, ["Debate exchange", "Qwen3 judgment", "Validate output", "Apply game rules", "Scores & outcome"], 70, 209, 1458,
         [TEXT, TEAL, TEAL, GOLD, GOLD])
    for i, (title, desc, ink) in enumerate([
        ("Judge evaluates", "Independent five-criterion scores, evidence verdicts, fallacy types and challenges.", TEAL),
        ("Validator checks", "Structured JSON, numeric ranges, exact argument and source quotes.", TEAL),
        ("Engine resolves", "Apply rubric caps and match rules. The earlier H3 build also uses mode-specific HP penalties.", GOLD),
    ]):
        x = 70 + i * 490
        d.rect(x, 309, 466, 189, PANEL)
        section(d, x + 20, 329, 427, title, desc, ink)
    d.rect(70, 545, 1458, 244, DEEP, LINE)
    d.text(94, 562, 1408, "ILLUSTRATIVE CHALLENGE  /  SLIPPERY SLOPE", 20, TEAL, True)
    d.text(94, 608, 678, "Opponent  “If we allow students to skip one lecture, eventually nobody will attend university anymore.”", 25)
    d.text(94, 697, 678, "Player  “Allowing one absence does not imply that everyone will stop attending.”", 24)
    d.line(805, 610, 805, 758, LINE)
    d.text(842, 615, 630, "Valid challenge", 35, TEAL, True)
    d.text(842, 674, 630, "The argument jumps from a limited exception to a universal consequence without a connecting reason.", 26)

    benchmark_slide(d, component, candidates, modes)
    human_slide(d)
    comparison_slide(d)
    playtest_priorities(d)
    conclusion(d)


def benchmark_slide(d, component, candidates, modes):
    d.slide("Benchmark & experimental results", "PRELIMINARY EVIDENCE",
            foot="Sources  •  nlp-fixture-test.json  •  model-candidates-1-summary.json  •  debate-modes.json")
    d.text(70, 187, 700, "Component checks", 33, BLUE, True)
    d.text(70, 233, 698, "Held-out rules-only synthetic cases  ·  n = 2 per task", 23, MUTED)
    labels = [("E1", "Fallacy", "accuracy"), ("E2", "Consistency", "accuracy"),
              ("E3", "Relevance", "accuracy"), ("E4", "Mining", "exactMatch")]
    for i, (code, name, key) in enumerate(labels):
        y = 296 + i * 85
        value = component["metrics"][code][key]
        d.text(71, y, 310, f"{code}  {name}", 25, TEXT, True)
        d.rect(344, y + 8, 294, 21, LINE)
        if value:
            d.rect(344, y + 8, max(1, round(294 * value)), 21, BLUE)
        d.text(653, y - 1, 104, f"{value:.0%}", 27, BLUE, True, "right")
        d.text(73, y + 35, 265, "Exact match" if key == "exactMatch" else "Accuracy", 17, MUTED)
    d.text(72, 660, 685, "Lexical relevance missed both relevant cases.", 24, GOLD, True)
    d.text(72, 704, 685, "The mining cases contain no positive evidence spans.", 21, MUTED)

    h2, rag = candidates["E5_E7"], candidates["E8"]
    hybrid, baseline = [entry["meanGenerationMs"] / 1000 for entry in h2["arms"]]
    off, on = [entry["meanGenerationMs"] / 1000 for entry in rag["arms"]]
    accepted = " / ".join(
        f"{row['generatedArguments']}/{row['attempts']}" for row in modes["summary"].values())
    d.rect(798, 181, 732, 601, DEEP)
    d.text(825, 201, 678, "Local Qwen3 comparisons", 33, PURPLE, True)
    for i, (title, metric, status, ink) in enumerate([
        ("Hybrid vs LLM-only  ·  retrieval off", f"{hybrid:.2f} s vs {baseline:.2f} s mean generation", f"{h2['completePairs']}/{h2['inputs']} paired replies  ·  quality ratings pending", PURPLE),
        ("Hybrid  ·  retrieval on vs off", f"{on:.2f} s vs {off:.2f} s mean generation", f"{rag['completePairs']}/{rag['inputs']} pairs  ·  {rag['returnedCitations']} links  ·  correctness unmeasured", TEAL),
        ("Mode pilot  ·  four English inputs per mode", f"{accepted} accepted replies", "Warrior / Debater / Scholar  ·  evidence checks rejected seven", GOLD),
    ]):
        y = 266 + i * 163
        d.line(825, y, 1503, y)
        d.text(826, y + 14, 676, title, 23, TEXT, True)
        d.text(826, y + 55, 676, metric, 33, ink, True)
        d.text(826, y + 107, 676, status, 20, MUTED)


def human_slide(d):
    d.slide("Human evaluation", "STUDY DESIGN", "H1–H3 results pending  •  H4 deferred",
            foot="Sources  •  docs/HUMAN_EVALUATION.md  •  docs/STUDY_RUN.md  •  H1–H4 questionnaires")
    cards = [
        ("H1", "AI judge reliability", "30 pairs · 3–5 raters per pair", "Human vs AI scores, rank agreement, error and winner agreement.", "Human score →", "AI score ↑", BLUE),
        ("H2", "Counterargument quality", "30 pairs · 15–20 people · ~6 each", "Blind preference and paired rubric ratings for hybrid vs LLM-only.", "Hybrid / LLM-only / Equal", "Preference ↑", PURPLE),
        ("H3", "Gameplay experience", "15–20 people · one H3 match each", "Enjoyment, challenge, fairness, satisfaction and replay intent.", "Experience items →", "Rating ↑", TEAL),
        ("H4", "Retrieval reliability", "Original plan · 30 inputs · 3–5 evaluators", "Factual correctness and citation support, RAG on vs off.", "With RAG / Without RAG", "Support ↑", MUTED),
    ]
    for index, (code, title, sample, body, xlabel, ylabel, ink) in enumerate(cards):
        x = 71 + 741 * (index % 2)
        y = 239 + 278 * (index // 2)
        d.rect(x, y, 718, 256, PANEL, LINE)
        d.text(x + 22, y + 16, 665, f"{code}  {title}", 30, ink, True)
        d.text(x + 23, y + 63, 670, sample, 21, TEXT, True)
        d.text(x + 23, y + 111, 350, body, 22, MUTED)
        gx, gy = x + 393, y + 110
        d.rect(gx, gy, 301, 123, DEEP)
        d.text(gx + 12, gy + 7, 272, ylabel, 15, MUTED)
        d.line(gx + 16, gy + 31, gx + 16, gy + 84, LINE)
        d.line(gx + 16, gy + 84, gx + 288, gy + 84, LINE)
        d.text(gx + 24, gy + 42, 250, "Deferred" if code == "H4" else "Pending data", 19, ink, True, "center")
        d.text(gx + 15, gy + 93, 270, xlabel, 15, MUTED, align="center")


def comparison_slide(d):
    d.slide("Competition is the experience", "COMPETITIVE COMPARISON",
            foot="Comparison is at the interaction-design level  •  OpenAI ChatGPT capabilities overview in appendix")
    d.table(70, 207, [324, 344, 383, 407], 62, [
        ("Dimension", "Social discussions", "AI chat (e.g. ChatGPT)", "RageBait"),
        ("Primary purpose", "Social interaction", "General conversation / tasks", "Competitive entertainment"),
        ("AI opponent", "Varies by community", "Can play one on request", "Assigned at setup"),
        ("Structured rounds", "Group may organize them", "Can follow prompted rules", "Timed format built in"),
        ("Opponent personalities", "Human participants", "Prompted personas", "Three selectable policies"),
        ("Argument evaluation", "Peer responses", "Can apply a supplied rubric", "Five criteria for each side"),
        ("Fallacy challenges", "Informal call-outs", "Can assess a challenge", "Validated in round review"),
        ("Winning condition", "Varies by discussion", "Define through prompting", "Built-in points and tiebreak"),
    ], size=22)
    d.text(71, 749, 1453, "Conversation is the interaction. Competition is the experience.", 36, TEXT, True)


def future_slide(d):
    d.slide("Make the debate sharper", "FUTURE IMPROVEMENTS", accent=BLUE,
            foot="Proposed work  •  Current implementation uses static portraits and has no playable strategic abilities")
    d.rect(70, 191, 870, 615, PANEL, LINE)
    d.rect(70, 191, 870, 5, BLUE)
    d.text(96, 221, 816, "NLP development", 48, BLUE, True)
    priorities = [
        ("Improve the analyzer", "Fine-tune argument extraction with larger multilingual annotated datasets."),
        ("Compare meaning", "Add semantic relevance and consistency. Improve logical fallacy classification."),
        ("Calibrate judgment and replies", "Use human ratings to calibrate the judge and improve contextual counterarguments."),
        ("Strengthen evidence and speed", "Improve RAG and citation reliability. Reduce inference latency."),
    ]
    for i, (title, body) in enumerate(priorities):
        y = 306 + i * 116
        d.line(98, y, 910, y, LINE)
        section(d, 99, y + 11, 806, title, body, TEXT)
    d.rect(964, 191, 564, 270, DEEP, LINE)
    d.text(987, 206, 510, "Strategic abilities", 32, GOLD, True)
    for i, title in enumerate(["Argument Hint", "Critical Strike", "Fallacy Radar", "Evidence Search"]):
        x = 989 + (i % 2) * 259
        y = 264 + (i // 2) * 63
        d.rect(x, y, 42, 42, PANEL, LINE, rounded=True)
        if i < 2:
            d.text(x + 1, y + 3, 40, ["?", "↑"][i], 27, GOLD, True, "center")
        else:
            d.rect(x + 11, y + 10, 18, 18, PANEL, GOLD, kind=MSO_SHAPE.OVAL)
            if i == 2:
                d.line(x + 20, y + 6, x + 20, y + 32, GOLD)
                d.line(x + 7, y + 19, x + 33, y + 19, GOLD)
            else:
                d.line(x + 27, y + 26, x + 33, y + 32, GOLD, 3)
        d.text(x + 50, y + 9, 204, title, 21, TEXT, True)
    d.text(990, 403, 510, "Abilities could reuse improved NLP.", 20, MUTED)
    d.rect(964, 478, 564, 328, DEEP, LINE)
    d.text(987, 495, 515, "Future UI Concept — Not Implemented", 22, GOLD, True)
    d.rect(989, 539, 515, 138, "322437")
    d.portrait("player", 998, 545, 140, 126)
    d.portrait("keyboard-warrior", 1355, 545, 140, 126)
    d.rect(1145, 584, 203, 43, "632B35", RED, rounded=True)
    d.text(1155, 591, 183, "OBJECTION", 28, TEXT, True, "center")
    d.text(988, 698, 515, "Animated avatars, expressions and character reactions", 21, TEXT)
    d.text(988, 758, 515, "Objection effects · camera motion · sound", 20, MUTED)


def conclusion(d):
    d.slide("RageBait — Where Arguments Become Gameplay.", foot="NLP final project  •  Hanyang ERICA")
    d.portrait("player", 76, 93, 470, 629)
    d.rect(558, 93, 975, 629, DEEP, LINE)
    d.rect(558, 93, 975, 6, RED)
    d.text(591, 127, 904, "RageBait", 92, TEXT, True)
    d.text(596, 250, 891, "Where Arguments Become Gameplay.", 42, RED, True)
    for i, (verb, work, color) in enumerate([
        ("Understand", "Structured argument analysis", BLUE),
        ("Challenge", "Hybrid counterargument generation", PURPLE),
        ("Evaluate", "Automated argument evaluation", TEAL),
    ]):
        y = 350 + i * 85
        d.line(597, y, 1491, y, LINE)
        d.text(597, y + 18, 267, verb, 33, color, True)
        d.text(869, y + 25, 622, work, 26, TEXT)
    d.text(596, 629, 891, "Thank you  /  Q&A", 36, TEXT, True)
    d.text(595, 758, 900, "Human-evaluation findings pending.", 22, MUTED)


def appendix(d, component, candidates, modes, build):
    d.slide("Detailed system architecture", "APPENDIX  /  IMPLEMENTATION", accent=BLUE,
            foot="Source  •  src/main.tsx, src/timed-turn.ts, src/game.ts, server/opponent.mjs")
    for i, (title, steps, ink) in enumerate([
        ("Opponent path", ["Motion + history", "Mode + retrieval", "Hybrid analysis", "Qwen3 opponent", "Reply validator"], PURPLE),
        ("Judge path", ["Completed exchange", "Judge source context", "Qwen3 judge", "Quote checks", "Game rules"], TEAL),
        ("Public game loop", ["Agree opens", "Timed turns + POI", "Score each round", "Five-round total", "Winner / tie judge"], GOLD),
    ]):
        y = 219 + i * 191
        d.text(71, y, 1455, title, 31, ink, True)
        flow(d, steps, 71, y + 58, 1457, [ink] * 5)
    d.text(72, 775, 1456, "The structured opponent analysis and the judge are separate paths. The judge reads debate text and source excerpts.", 23, MUTED)

    d.slide("Full argument evaluation rubric", "APPENDIX  /  JUDGING", accent=TEAL, foot="Sources  •  H1.md  •  src/model-judge.ts")
    d.table(69, 192, [392, 1065], 81, [
        ("Criterion  /  1–5", "What the judge checks"),
        ("Logic", "The conclusion follows from the stated reasons."),
        ("Counterargument", "The response addresses the strongest relevant opposing point available."),
        ("Relevance", "The argument materially contributes to the current motion."),
        ("Consistency", "The position is compatible with the speaker’s earlier claims."),
        ("Support", "The evidence or reasoning suits the claim type."),
    ], size=26, accent=TEAL)
    d.text(70, 708, 1456, "Anchors  /  1 weak · 3 adequate · 5 consistently strong. Maximum 25 per side and round.", 24, TEXT, True)
    d.text(70, 759, 1456, "H1 uses 3 for counterargument on an opener with no prior opposing point, and asks the rater to flag it.", 22, MUTED)

    d.slide("Fallacy categories and examples", "APPENDIX  /  JUDGING", accent=TEAL,
            foot="Sources  •  src/model-judge.ts  •  src/analysis/contract.ts  •  Examples below are illustrative")
    d.table(69, 190, [355, 1103], 83, [
        ("Category", "Illustrative argument"),
        ("Ad hominem", "“Your plan is wrong because you’re clueless.”"),
        ("Straw man", "“You’d allow an exception, so you want to remove every rule.”"),
        ("Slippery slope", "“If one lecture is optional, the whole university will stop teaching.”"),
        ("False dilemma", "“Either we keep every class compulsory or nobody learns anything.”"),
        ("Red herring", "“Why discuss attendance when the cafeteria is so overpriced?”"),
        ("Hasty generalization", "“One student skipped a class and failed, so everyone who skips will fail.”"),
    ], size=25, accent=TEAL)

    d.slide("Mode policies and match rules", "APPENDIX  /  GAME ENGINE", foot="Sources  •  src/debate-modes.ts  •  src/game.ts  •  src/main.tsx")
    d.table(69, 202, [346, 365, 373, 374], 72, [
        ("Policy", "Keyboard Warrior", "Debater", "Scholar"),
        ("Intensity", "Respectful / Casual / Heated", "Respectful / Casual", "Respectful"),
        ("Factual evidence", "Optional", "Encouraged", "Required"),
        ("Source retrieval", "Opt-in", "Factual turns or opt-in", "Curated context every turn"),
        ("Deliberate fallacies", "Policy permits occasional use", "Avoid", "Avoid"),
        ("H3 HP fallacy penalty", "Validated challenge", "Validated challenge", "Judge-confirmed"),
    ], size=22)
    section(d, 71, 671, 700, "Current public match", "Five timed rounds. Confirmed issues can cap rubric criteria. Highest total score wins.", TEAL)
    section(d, 809, 671, 711, "Earlier H3 match", "HP damage, mode-specific evidence penalties and a possible Final Stand remain available on the study route.", GOLD)

    d.slide("E1–E4  /  held-out analyzer checks", "APPENDIX  /  COMPONENT BENCHMARK", accent=BLUE,
            foot="Source  •  evaluation/results/nlp-fixture-test.json  •  rules-0.2  •  fallback disabled")
    metrics = component["metrics"]
    d.table(69, 201, [190, 112, 195, 470], 74, [
        ("Experiment", "Scored", "Primary metric", "Held-out observations"),
        ("E1  Fallacy", str(metrics["E1"]["scored"]), f"{metrics['E1']['accuracy']:.0%} accuracy", "One none and one slippery slope, both correct."),
        ("E2  Consistency", str(metrics["E2"]["scored"]), f"{metrics['E2']['accuracy']:.0%} accuracy", "One consistent predicted neutral. One neutral correct."),
        ("E3  Relevance", str(metrics["E3"]["scored"]), f"{metrics['E3']['accuracy']:.0%} accuracy", "Both relevant cases predicted off-topic."),
        ("E4  Mining", str(metrics["E4"]["scored"]), f"{metrics['E4']['exactMatch']:.0%} exact match", "Annotated claim and reason spans matched exactly."),
    ], size=20, accent=BLUE)
    d.text(1060, 202, 467, "Accuracy (E1–E3) and exact match (E4)", 20, BLUE, True)
    d.percent_chart(1057, 243, 470, 329, ["E1", "E2", "E3", "E4"],
                    [metrics[key]["accuracy"] for key in ("E1", "E2", "E3")] + [metrics["E4"]["exactMatch"]])
    section(d, 71, 625, 1455, "Scope", "Two English test fixtures, one topic family. E4 evidence precision, recall and F1 are unavailable because the held-out set has no positive evidence spans.", BLUE)
    d.text(72, 753, 1455, "All-split smoke run: six synthetic cases including development and training families. Keep those results separate from held-out results.", 21, MUTED)

    d.slide("Matched model runs and inference latency", "APPENDIX  /  SYSTEM BENCHMARK", accent=PURPLE,
            foot="Sources  •  model-candidates-1-summary.json  •  debate-modes.json  •  docs/LOCAL_OPPONENT.md")
    experiments = [("H2 candidate run", "Hybrid vs LLM-only · RAG off", candidates["E5_E7"]),
                   ("Retrieval candidate run", "Hybrid · RAG off vs on", candidates["E8"])]
    rows = [("Run", "Conditions", "Complete pairs", "Mean generation")]
    for name, arms, record in experiments:
        times = " / ".join(f"{arm['meanGenerationMs'] / 1000:.2f} s" for arm in record["arms"])
        rows.append((name, arms, f"{record['completePairs']}/{record['inputs']}", times))
    d.table(69, 190, [385, 465, 280, 328], 61, rows, size=23, accent=PURPLE)
    d.text(71, 394, 1454, "English mode pilot  /  same four inputs per mode, Hybrid, Qwen3 4B", 28, TEXT, True)
    rows = [("Mode", "Accepted", "Mean attempt", "Mean judge / 25")]
    mode_labels = ["Keyboard Warrior", "Debater", "Scholar"]
    for label, entry in zip(mode_labels, modes["summary"].values(), strict=True):
        score = entry["judgeMeanQualityOutOf25"]
        rows.append((label, f"{entry['generatedArguments']}/{entry['attempts']}",
                     f"{entry['meanResponseLatencyMs'] / 1000:.2f} s",
                     "Unavailable" if score is None else f"{score:.2f} (n={entry['judgedArguments']})"))
    d.table(69, 451, [385, 260, 360, 453], 61, rows, size=23, accent=PURPLE)
    d.text(72, 723, 1454, "Candidate corpus  /  10 underlying scenarios × 3 languages, across 3 topic families.", 22, MUTED)
    d.text(72, 765, 1454, "Mode pilot  /  0 human ratings. Judge scored 1/3 fallacy labels and 3/3 challenge verdicts on 3 labelled exchanges.", 21, MUTED)

    d.slide("Human evaluation methodology", "APPENDIX  /  STUDY PLAN", foot="Sources  •  docs/HUMAN_EVALUATION.md  •  docs/STUDY_RUN.md  •  evaluation/questionnaires")
    d.table(69, 199, [104, 376, 532, 446], 112, [
        ("Study", "Planned sample", "Procedure", "Report"),
        ("H1", "30 pairs · 3–5 independent ratings per pair", "Hide AI scores. Exclude judges from their own matches.", "Spearman correlation, MAE, winner agreement with ties."),
        ("H2", "30 matched pairs · 15–20 participants · about 6 pairs each", "Blind A/B order. Rate separately, then choose A, B or Equal.", "Preference split and paired differences by criterion."),
        ("H3", "15–20 participants · one full H3 match each", "Match pre/post forms by study code and session. Report attrition.", "Experience ratings, paired changes and feedback themes."),
        ("H4", "Deferred · original plan 30 inputs and 3–5 evaluators", "Hold hybrid settings fixed. Switch retrieval, blind arm labels.", "Factual accuracy, citation support and unanswered cases."),
    ], size=22)
    d.text(72, 781, 1456, "Rates require consented records and denominators. All four planned human result sets are currently empty.", 21, MUTED)

    d.slide("Retrieval and citation validation", "APPENDIX  /  EVIDENCE PIPELINE", accent=TEAL,
            foot="Sources  •  src/retrieval.ts  •  src/opponent.ts  •  src/model-judge.ts  •  model-candidates-1-summary.json")
    flow(d, ["Mode policy", "Curated source", "Optional Wikipedia", "Verify claim link", "Show citation"], 70, 206, 1458, [TEAL] * 5)
    section(d, 70, 328, 706, "Source access", "The fixed Wikipedia query is motion-specific. A failed, empty or timed-out lookup preserves any curated source.", TEAL)
    section(d, 813, 328, 708, "Validation", "Require source ID, exact claim and exact excerpt. Opponent evidence checks can rewrite or reject a reply.", TEAL)
    d.rect(69, 523, 1459, 248, DEEP, LINE)
    rag = candidates["retrieval"]
    d.text(94, 543, 1413, "Archived RAG comparison", 32, TEAL, True)
    d.text(94, 610, 1413, f"{rag['recallAt5']:.0%} Recall@5  ·  {rag['recallCases']} RAG-on inputs  ·  {candidates['E8']['returnedCitations']} returned citation links", 30, TEXT, True)
    d.text(94, 676, 1390, "Recall measures coverage of the supplied local references. Human citation correctness has zero assessed links.", 25, MUTED)

    d.slide("Known limitations", "APPENDIX  /  INTERPRETATION", foot="Sources  •  docs/ARGUMENT_ANALYSIS.md  •  docs/LOCAL_OPPONENT.md  •  docs/DEMO_REHEARSAL.md")
    for i, (title, body, ink) in enumerate([
        ("Lexical rules and language coverage", "Mining supports English, Korean and Malay. Other rule modules are English-only. Paraphrases and implicit claims remain difficult.", BLUE),
        ("Mode reliability and local inference", "Evidence gates rejected seven of twelve mode attempts. Small quantized model output, latency and fallback behavior vary by turn.", PURPLE),
        ("Evaluation coverage", "The component test has two synthetic examples. The candidate run contains translated variants. Human preference and judge agreement remain pending.", TEAL),
        ("Documentation and study build", "The older specification emphasizes HP. The public timed mode uses points and end-of-match feedback. The H3 route preserves the earlier HP format.", GOLD),
    ]):
        y = 202 + i * 151
        d.rect(70, y, 6, 119, ink)
        section(d, 95, y + 3, 1419, title, body, ink)

    d.slide("Model configuration and hardware", "APPENDIX  /  REPRODUCIBILITY", accent=PURPLE,
            foot="Sources  •  demo-build.json  •  model-candidates-1-summary.json  •  docs/LOCAL_OPPONENT.md")
    model, gen, judge = build["model"], candidates["generationSettings"], candidates["judgeSettings"]
    d.table(69, 201, [412, 1046], 67, [
        ("Setting", "Recorded configuration"),
        ("Checkpoint", f"{model['name']}  ·  {model['quantization']}  ·  context {model['context']} tokens"),
        ("Runtime / GPU", "Portable llama.cpp server bundled with Ollama 0.40.19  ·  RTX 4050 Laptop, 6141 MiB"),
        ("Decoding", f"Temperature {gen['temperature']}  ·  seed {gen['seed']}  ·  thinking off  ·  timeout {gen['timeoutMs'] // 1000} s"),
        ("Archived candidate generation", f"{gen['promptVersion']}  ·  up to {gen['numPredict']} tokens"),
        ("Archived candidate judging", f"{judge['promptVersion']}  ·  up to {judge['numPredict']} tokens"),
        ("Checkpoint SHA-256", model["sha256"]),
    ], size=22, accent=PURPLE)
    d.text(73, 700, 1455, "Generation means and model-mode attempt means use different timing scopes. Compare paired conditions within each run.", 24, MUTED)

    d.slide("Technical references", "APPENDIX  /  SOURCES", foot="A workspace copy of the implementation and archived results was used as the primary evidence.")
    references = [
        ("RageBait repository", "https://github.com/Jeminana/RageBait", "Implementation, source assets, evaluation and questionnaires"),
        ("Qwen3 Technical Report", "https://arxiv.org/abs/2505.09388", "Qwen3 model family and technical background"),
        ("MediaWiki Action API  /  Search", "https://www.mediawiki.org/wiki/API:Search", "Public article search used by the retrieval layer"),
        ("OpenAI  /  ChatGPT capabilities", "https://help.openai.com/en/articles/9260256-chatgpt-capabilities-overview", "General-purpose conversational assistant"),
        ("4 Day Week Global  /  UK pilot", "https://www.4dayweek.com/uk-pilot-results", "Curated source used in the workweek fixture"),
    ]
    for i, (name, url, desc) in enumerate(references):
        y = 197 + i * 110
        d.line(69, y, 1527, y)
        d.text(70, y + 12, 1448, name, 27, BLUE, True, link=url)
        d.text(70, y + 48, 1448, desc, 22, MUTED)

    for title, left, right, left_label, right_label, crop_left, crop_right in [
        ("Demo backup  /  setup and response", "01-welcome", "05-debater-exchange",
         "Choose a motion, side and opponent", "Send an argument and show the scripted rebuttal", SETUP, ARENA),
        ("Demo backup  /  challenge and result", "08-validated-fallacy", "07-results",
         "Round 2  /  opponent flags an unsupported leap", "Round 5  /  winner, scores and per-round review",
         (448, 0, 1473, 762), (419, 75, 1485, 963)),
        ("Demo backup  /  two more languages", "12-korean", "13-malay",
         "Korean fixture match", "Malay fixture match", ARENA, ARENA),
    ]:
        d.slide(title, "APPENDIX  /  OFFLINE DEMONSTRATION", foot="Original screenshots from the current timed game  •  Scripted fixture replies and scoring")
        d.text(71, 187, 707, left_label, 25, TEXT, True)
        d.text(814, 187, 707, right_label, 25, TEXT, True)
        d.screenshot(left, 70, 242, 714, 542, crop_left)
        d.screenshot(right, 813, 242, 714, 542, crop_right)

    d.slide("Scholar’s evidence panel", "APPENDIX  /  OFFLINE DEMONSTRATION", accent=TEAL,
            foot="Current timed game  •  The Scholar fixture attaches a curated workweek reference")
    d.screenshot("11-scholar-citation", 70, 218, 945, 567, (425, 222, 1492, 865))
    d.screenshot("11-scholar-citation", 1045, 300, 483, 350, (1085, 530, 1473, 817))
    d.text(1045, 695, 483, "Expanded citation in the scripted reply", 24, TEXT, True)

    live = BASE / "assets/screenshots/14-live-hybrid.png"
    if live.exists():
        d.slide("A live Qwen3 opening", "APPENDIX  /  LOCAL MODEL VERIFICATION", accent=PURPLE,
                foot="Single qualitative check  •  Current public game  •  Local Qwen3 Hybrid  •  Keyboard Warrior")
        d.screenshot(live.stem, 69, 204, 935, 589, (424, 83, 1493, 858))
        section(d, 1038, 260, 484, "What ran", "The opponent held Agree and opened Round 1. The API returned a generated reply and the arena displayed it.", PURPLE)
        section(d, 1038, 485, 484, "What the screenshot shows", "The opener acknowledges the player before a player argument exists. Its Microsoft claim has no citation.", GOLD)


def main():
    prepare_assets()
    deck = Deck()
    component = read_report("nlp-fixture-test.json")
    candidates = read_report("model-candidates-1-summary.json")
    modes = read_report("debate-modes.json")
    build = read_report("demo-build.json")
    main_slides(deck, component, candidates, modes)
    appendix(deck, component, candidates, modes, build)
    playtest_evidence(deck)
    future_slide(deck)
    script = (BASE / "PRESENTATION_SCRIPT.md").read_text(encoding="utf-8")
    segments = re.split(r"^## (\d{2} \| [^\n]+)\n", script, flags=re.MULTILINE)
    assert len(segments) == 31, "Expected 15 main slide scripts"
    for index, slide in enumerate(deck.presentation.slides):
        deck.current = slide
        if index < 15:
            heading, body = segments[index * 2 + 1:index * 2 + 3]
            deck.note(heading + "\n\n" + body.strip().replace("**", ""))
        elif not slide.has_notes_slide:
            deck.note("Backup slide for Q&A. " + deck.titles[index])
    deck.save()
    print(f"Saved {len(deck.titles)} slides, PDF and PNG previews.")


if __name__ == "__main__":
    main()
