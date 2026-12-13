import argparse
import csv
import hashlib
import itertools
import json
import random
import re
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean
from time import perf_counter

HERE = Path(__file__).resolve().parent
LOCAL = HERE / ".local"
LABELS = ("relevant", "off_topic")
SEED = 42
MODEL = "sentence-transformers/all-MiniLM-L6-v2"
REVISION = "1110a243fdf4706b3f48f1d95db1a4f5529b4d41"
STOP = set("""
a an and are as at be because been both but by can could did do does either every
for from had has have i if in is it its may might must never no not of on or our
should so than that the their them then these they this those to today tomorrow
until was we were what when which who will with would you your
""".split())
CATEGORIES = {
    "high": "relevant_high_overlap",
    "low": "relevant_low_overlap",
    "synonym": "relevant_synonyms",
    "morphology": "relevant_morphology",
    "indirect": "relevant_indirect",
    "low_off": "off_topic_low_overlap",
    "shared": "off_topic_shared_keywords",
    "context": "off_topic_contextual",
}


def csv_write(path, rows):
    fields = list(dict.fromkeys(field for row in rows for field in row))
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)


def hash_file(path):
    with path.open("rb") as handle:
        return hashlib.file_digest(handle, "sha256").hexdigest()


def words(text):
    return re.findall(r"[a-z]+", text.lower())


def shingles(text):
    tokens = words(text)
    return set(zip(tokens, tokens[1:], tokens[2:], tokens[3:]))


def near(first, second):
    a, b = shingles(first), shingles(second)
    union = a | b
    return words(first) == words(second) or (bool(union) and len(a & b) / len(union) >= 0.5)


def synthetic_rows():
    rows = []
    index = 0
    for line in (HERE / "challenge.txt").read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        if line.startswith("@"):
            split, motion = line[1:].split("|", 1)
            index += 1
            continue
        category, text, rationale = line.split("|")
        label = "off_topic" if category in {"low_off", "shared", "context"} else "relevant"
        rows.append(dict(id=f"SYN-{len(rows)+1:03}", topic_id=f"M{index:02}", split=split,
                         dataset="synthetic", motion=motion, text=text, gold=label,
                         category=CATEGORIES[category], rationale=rationale))
    assert len(rows) == 200 and index == 20
    assert {row["motion"] for row in rows if row["split"] == "dev"}.isdisjoint(
        row["motion"] for row in rows if row["split"] == "test")
    for first, second in itertools.combinations(rows, 2):
        if near(first["text"], second["text"]):
            raise ValueError(f"Duplicate text: {first['id']}, {second['id']}")
    return rows


def review_template(rows):
    verification = []
    for row in rows:
        review_id = hashlib.sha256(f"RageBait blind review {row['id']}".encode()).hexdigest()[:16]
        verification.append(dict(review_id=f"RB-{review_id}", motion=row["motion"], text=row["text"],
                                 reviewer_label="", reviewer_rationale="", reviewer_id=""))
    random.Random(SEED).shuffle(verification)
    return verification


def public_rows(folder):
    names = ("touche-queries.jsonl", "touche-qrels.tsv", "touche-corpus.jsonl")
    query_file, qrels_file, corpus_file = [folder / name for name in names]
    with query_file.open(encoding="utf-8") as handle:
        motions = {str(row["_id"]): row["text"] for row in map(json.loads, handle)}
    with qrels_file.open(encoding="utf-8", newline="") as handle:
        qrels = list(csv.DictReader(handle, delimiter="\t"))
    judgments = defaultdict(dict)
    for row in qrels:
        grade = int(row["score"])
        if grade in (0, 1, 2):
            judgments[row["query-id"]][row["doc-id"]] = grade
    wanted = {doc for group in judgments.values() for doc in group}
    texts = {}
    with corpus_file.open(encoding="utf-8") as handle:
        for row in map(json.loads, handle):
            doc = str(row["_id"])
            if doc in wanted and 25 <= len(words(row["text"])) <= 140:
                texts[doc] = " ".join(row["text"].split())
    rng = random.Random(SEED)
    topics = sorted(q for q, docs in judgments.items()
                    if all(sum(doc in texts and (grade > 0) == label
                               for doc, grade in docs.items()) >= 8 for label in (False, True)))
    rng.shuffle(topics)
    if len(topics) < 11:
        raise ValueError(f"Only {len(topics)} eligible Touché topics")
    rows = []
    used = set()
    for index, topic in enumerate(topics[:20]):
        for positive, label in zip((True, False), LABELS):
            candidates = sorted(doc for doc, grade in judgments[topic].items()
                                if doc in texts and (grade > 0) == positive)
            rng.shuffle(candidates)
            count = 0
            for doc in candidates:
                text = texts[doc]
                article = doc.rsplit("-", 1)[0]
                if article in used or any(near(text, row["text"]) for row in rows):
                    continue
                rows.append(dict(id=f"T-{topic}-{doc}", topic_id=topic,
                                 split="dev" if index < 6 else "test", dataset="touche_v3",
                                 motion=motions[topic], text=text, gold=label,
                                 category="benchmark_untyped", rationale=f"Human relevance grade {judgments[topic][doc]}"))
                used.add(article)
                count += 1
                if count == 5:
                    break
    return rows


def production(mode, rows):
    call = subprocess.run(["node", str(HERE / "production.mjs")],
                          input=json.dumps({"mode": mode, "rows": rows}), encoding="utf-8",
                          check=True, capture_output=True, cwd=HERE.parents[1])
    return json.loads(call.stdout)


def score_div(a, b):
    return a / b if b else None


def metrics(rows):
    table = Counter((row["gold"], row["prediction"]) for row in rows)
    support = Counter(row["gold"] for row in rows)
    predicted = Counter(row["prediction"] for row in rows)
    tp, tn = (table[label, label] for label in LABELS)
    fp, fn = table["off_topic", "relevant"], table["relevant", "off_topic"]
    f1 = {label: score_div(2 * table[label, label], support[label] + predicted[label])
          for label in LABELS}
    return dict(n=len(rows), relevant=support["relevant"], off_topic=support["off_topic"],
                missing=len(rows) - sum(predicted[label] for label in LABELS),
                accuracy=score_div(tp + tn, len(rows)), precision=score_div(tp, predicted["relevant"]),
                recall=score_div(tp, support["relevant"]),
                macro_f1=mean(value for value in f1.values() if value is not None),
                relevant_f1=f1["relevant"], off_topic_f1=f1["off_topic"],
                fpr=score_div(fp, support["off_topic"]), fnr=score_div(fn, support["relevant"]),
                tp=tp, tn=tn, fp=fp, fn=fn, average_ms=mean(row["ms"] for row in rows))


def predict(score, threshold):
    return LABELS[0] if score >= threshold else LABELS[1]


def tune(rows, lower):
    dev = [row for row in rows if row["split"] == "dev"]
    trials = []
    for step in range(lower, 101):
        threshold = step / 100
        classified = [dict(row, prediction=predict(row["score"], threshold)) for row in dev]
        trials.append((metrics(classified)["macro_f1"], threshold))
    return max(trials)


def lexical():
    import nltk
    from nltk.stem import WordNetLemmatizer

    nltk.data.path.insert(0, str(LOCAL / "nltk_data"))
    lemmatizer = WordNetLemmatizer()
    mapping = {"N": "n", "V": "v", "J": "a", "R": "r"}

    def normalize(text):
        tokens = words(text)
        return {lemma for token, tag in nltk.pos_tag(tokens) if token not in STOP
                if (lemma := lemmatizer.lemmatize(token, mapping.get(tag[0], "n"))) not in STOP}

    def score(motion, text):
        a, b = normalize(motion), normalize(text)
        return len(a & b) / min(len(a), len(b)) if a and b else 0.0

    score("Libraries lend books.", "A library lent a book.")
    return score


def semantic(device):
    import torch
    from sentence_transformers import SentenceTransformer

    if device == "auto":
        device = "cuda" if torch.cuda.is_available() else "cpu"
    if device == "cpu":
        torch.set_num_threads(min(4, torch.get_num_threads()))
    local_model = LOCAL / "minilm"
    path = str(local_model) if (local_model / "model.safetensors").exists() else MODEL
    options = {"revision": REVISION} if path == MODEL else {}
    model = SentenceTransformer(path, device=device, local_files_only=True, **options)

    def score(motion, text):
        pair = model.encode([motion, text], normalize_embeddings=True, convert_to_tensor=True,
                            show_progress_bar=False)
        return float((pair[0] @ pair[1]).item())

    score("Libraries lend books.", "A library lent a book.")
    return score, torch.cuda.get_device_name() if device == "cuda" else "CPU"


def score_pairs(rows, scorer):
    results = []
    for row in rows:
        start = perf_counter()
        score = scorer(row["motion"], row["text"])
        results.append(dict(row, score=score, ms=(perf_counter() - start) * 1000))
    return results


def evaluate(rows, lexical_score, semantic_score):
    baseline = production("relevance", rows)
    a = [dict(row, **result) for row, result in zip(rows, baseline["results"], strict=True)]
    for row in a:
        row["fallback_events"] = json.dumps(row.pop("fallbackEvents"), separators=(",", ":"))
    thresholds = {"A": dict(threshold=baseline["threshold"])}
    dev_labels = Counter(row["gold"] for row in rows if row["split"] == "dev")
    majority = max(LABELS, key=lambda label: (dev_labels[label], label == "off_topic"))
    m = [dict(row, prediction=majority, ms=0.0, source="constant") for row in rows]
    methods = {"majority": m, "A": a}
    for name, scorer, lower in (("B", lexical_score, 0), ("C", semantic_score, -100)):
        if scorer is None:
            continue
        dev = score_pairs([row for row in rows if row["split"] == "dev"], scorer)
        dev_f1, threshold = tune(dev, lower)
        thresholds[name] = dict(threshold=threshold, dev_macro_f1=dev_f1, search_min=lower / 100,
                                search_max=1.0, step=0.01)
        test = score_pairs([row for row in rows if row["split"] == "test"], scorer)
        scored = dev + test
        methods[name] = [dict(row, prediction=predict(row["score"], threshold)) for row in scored]
        if name == "B":
            fixed = baseline["threshold"]
            thresholds["B_fixed"] = dict(threshold=fixed)
            methods["B_fixed"] = [dict(row, prediction=predict(row["score"], fixed)) for row in scored]
    predictions = []
    results = []
    for method, scored in methods.items():
        test = [row for row in scored if row["split"] == "test"]
        predictions.extend(dict(row, method=method) for row in scored)
        groups = {"all": test}
        for name in sorted({row["category"] for row in test}):
            groups[name] = [row for row in test if row["category"] == name]
        for group, examples in groups.items():
            results.append(dict(dataset=rows[0]["dataset"], method=method, category=group,
                                **thresholds.get(method, {}), **metrics(examples)))
    return predictions, results, thresholds


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, default=HERE)
    parser.add_argument("--device", choices=["auto", "cpu", "cuda"], default="auto")
    parser.add_argument("--methods", default="ABC", choices=["A", "AB", "AC", "ABC"])
    parser.add_argument("--public", type=Path, help="Folder with the three Touché v3 source files")
    args = parser.parse_args()
    sys.path.insert(0, str(LOCAL / "python"))
    datasets = [synthetic_rows()]
    if args.public:
        datasets.append(public_rows(args.public))
    args.out.mkdir(parents=True, exist_ok=True)
    csv_write(args.out / "HUMAN_LABEL_VERIFICATION.csv", review_template(datasets[0]))
    b = lexical() if "B" in args.methods else None
    c, device = semantic(args.device) if "C" in args.methods else (None, None)
    predictions, results, protocol = [], [], {}
    for rows in datasets:
        run_predictions, run_results, thresholds = evaluate(rows, b, c)
        predictions.extend(run_predictions)
        results.extend(run_results)
        protocol[rows[0]["dataset"]] = {"thresholds": thresholds, "splits": dict(Counter(row["split"] for row in rows))}
    csv_write(args.out / "TOPIC_RELEVANCE_PREDICTIONS.csv", predictions)
    csv_write(args.out / "TOPIC_RELEVANCE_RESULTS.csv", results)
    metadata = dict(seed=SEED, methods=args.methods, semantic_device=device, semantic_revision=REVISION,
                    synthetic_sha256=hash_file(HERE / "challenge.txt"), datasets=protocol)
    (args.out / "topic-run.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(metadata, indent=2))


if __name__ == "__main__":
    main()
