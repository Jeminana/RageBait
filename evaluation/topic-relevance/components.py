import argparse
import csv
import json
import random
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path
from zipfile import ZipFile

from experiment import HERE, LOCAL, SEED, hash_file, production, score_div, words


def logic(path):
    labels = {"ad hominem": "ad_hominem", "false dilemma": "false_dilemma"}
    cases = []
    seen = set()
    with path.open(encoding="utf-8-sig", newline="") as file:
        for index, row in enumerate(csv.DictReader(file), 1):
            text, label = row["source_article"].strip(), row["updated_label"].strip()
            key = tuple(words(text))
            if label in labels and key and key not in seen:
                seen.add(key)
                cases.append(dict(id=f"LOGIC-{index}", text=text, motion="Assess the reasoning.",
                                  gold=labels[label]))
    return cases


def authored_fallacies():
    cases = []
    for line in (HERE / "fallacy-challenge.txt").read_text(encoding="utf-8").splitlines():
        if line and not line.startswith("#"):
            label, text, *opponent = line.split("|")
            cases.append(dict(id=f"FALL-SYN-{len(cases)+1:03}", text=text,
                              motion="Assess the reasoning.", gold=label,
                              opponent=opponent[0] if opponent else None))
    return cases


def snli(path):
    import pyarrow.parquet as parquet

    labels = {0: "consistent", 1: "neutral", 2: "contradiction"}
    candidates = defaultdict(list)
    for index, row in enumerate(parquet.read_table(path).to_pylist()):
        label = labels.get(row["label"])
        if label is not None and row["premise"].strip() and row["hypothesis"].strip():
            candidates[label].append(dict(id=f"SNLI-test-{index}", motion="Describe the same scene.",
                                          prior=row["premise"], text=row["hypothesis"], gold=label))
    picked = []
    seen = set()
    rng = random.Random(SEED)
    for label in labels.values():
        rng.shuffle(candidates[label])
        count = 0
        for case in candidates[label]:
            premise = tuple(words(case["prior"]))
            hypothesis = tuple(words(case["text"]))
            if premise not in seen and hypothesis not in seen:
                seen.update((premise, hypothesis))
                picked.append(case)
                count += 1
                if count == 40:
                    break
        assert count == 40
    return picked


def units(text):
    return len(text.encode("utf-16-le")) // 2


def iam(path):
    # CEPE assigns claim/evidence sentences to IDs within each released block.
    with ZipFile(path) as archive:
        source = next(name for name in archive.namelist() if name.endswith("/CEPE/test.txt"))
        data = archive.read(source).decode("utf-8")
    candidates = []
    for index, block in enumerate(re.split(r"\n\s*\n", data)):
        claims, evidence = {}, defaultdict(list)
        for line in block.splitlines():
            fields = line.split("\t")
            if len(fields) != 7:
                continue
            _, topic, _, _, sentence, doc, tags = fields
            sentence = sentence.strip()
            for tag in tags.split("|"):
                if tag.startswith("C-"):
                    claims[tag[2:]] = sentence
                elif tag.startswith(("E-B-", "E-I-")):
                    evidence[tag[4:]].append(sentence)
        for key in sorted(claims.keys() & evidence.keys()):
            claim = claims[key]
            for pos, support in enumerate(evidence[key]):
                if claim and support and claim != support:
                    candidates.append((index, topic, doc, key, pos, claim, support))
    random.Random(SEED).shuffle(candidates)
    seen = set()
    picked = []
    for block, topic, doc, key, pos, claim, support in candidates:
        norm_claim, norm_support = tuple(words(claim)), tuple(words(support))
        if not norm_claim or not norm_support or {norm_claim, norm_support} & seen:
            continue
        seen.update((norm_claim, norm_support))
        # Offsets are JavaScript UTF-16 units and match the composed input.
        start = units(claim) + 1
        picked.append(dict(id=f"IAM-test-{block}-{key}-{pos}", motion=topic,
                           text=f"{claim} {support}", document=doc,
                           gold={"claim": [(0, units(claim))], "evidence": [(start, start + units(support))]}))
        if len(picked) == 100:
            break
    assert len(picked) == 100
    return picked


def classified(cases, outputs, component, target_labels):
    records = []
    for case, result in zip(cases, outputs, strict=True):
        slot = result["analysis"][component]
        value = slot["value"] or {}
        record = dict(id=case["id"], gold=case["gold"], prediction=value.get("label", "unavailable"),
                      source=slot["source"], input_sha256=hashlib_text(case["text"]))
        for field in ("span", "priorSpan", "currentSpan"):
            if value.get(field):
                record[field] = [value[field]["start"], value[field]["end"]]
        records.append(record)
    matrix = Counter((row["gold"], row["prediction"]) for row in records)
    detail = {}
    for label in target_labels:
        tp = matrix[label, label]
        actual = sum(row["gold"] == label for row in records)
        guesses = sum(row["prediction"] == label for row in records)
        detail[label] = dict(support=actual, precision=score_div(tp, guesses),
                             recall=score_div(tp, actual), f1=score_div(2 * tp, actual + guesses))
    defined = [values["f1"] for values in detail.values() if values["f1"] is not None]
    return dict(n=len(records), accuracy=sum(a == b for a, b in matrix.elements()) / len(records),
                macro_f1=sum(defined) / len(defined), by_label=detail,
                missing=sum(row["prediction"] == "unavailable" for row in records),
                confusion={label: {guess: matrix[label, guess] for guess in sorted({b for _, b in matrix})}
                           for label in target_labels}), records


def hashlib_text(text):
    import hashlib
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def locate(span):
    return (span["start"], span["end"])


def span_text(text, offsets):
    start, end = offsets
    return text.encode("utf-16-le")[2 * start:2 * end].decode("utf-16-le")


def mining(cases, outputs):
    scores = defaultdict(Counter)
    records = []
    claim_without_punctuation = 0
    evidence_as_reason = 0
    for case, result in zip(cases, outputs, strict=True):
        slot = result["analysis"]["mining"]
        value = slot["value"] or {}
        guess = {
            "claim": [locate(value["claim"])] if value.get("claim") else [],
            "evidence": [locate(span) for span in value.get("evidence", [])],
            "reasons": [locate(span) for span in value.get("reasons", [])],
        }
        if guess["claim"]:
            expected_claim = span_text(case["text"], case["gold"]["claim"][0])
            actual_claim = span_text(case["text"], guess["claim"][0])
            claim_without_punctuation += expected_claim.rstrip(".?!").strip() == actual_claim.rstrip(".?!").strip()
        evidence_as_reason += case["gold"]["evidence"][0] in guess["reasons"]
        tokens = [(units(case["text"][:m.start()]), units(case["text"][:m.end()]))
                  for m in re.finditer(r"\b\w+\b", case["text"], re.UNICODE)]
        for role, spans in case["gold"].items():
            a, b = set(spans), set(guess[role])
            a_tokens = {i for i, (s, e) in enumerate(tokens) if any(s < end and e > start for start, end in a)}
            b_tokens = {i for i, (s, e) in enumerate(tokens) if any(s < end and e > start for start, end in b)}
            scores[role].update(dict(matches=len(a & b), gold=len(a), predicted=len(b),
                                     exact=int(a == b and slot["value"] is not None),
                                     token_matches=len(a_tokens & b_tokens), token_gold=len(a_tokens),
                                     token_predicted=len(b_tokens)))
        records.append(dict(id=case["id"], gold=case["gold"], prediction=guess,
                            source=slot["source"], input_sha256=hashlib_text(case["text"])))
    metrics = {}
    for role, c in scores.items():
        metrics[role] = dict(c, precision=score_div(c["matches"], c["predicted"]),
                             recall=score_div(c["matches"], c["gold"]),
                             f1=score_div(2 * c["matches"], c["predicted"] + c["gold"]),
                             exact_match=c["exact"] / len(cases),
                             token_f1=score_div(2 * c["token_matches"], c["token_predicted"] + c["token_gold"]))
    exact = sum(row["source"] != "unavailable" and all(row["prediction"][role] == spans
                for role, spans in row["gold"].items()) for row in records)
    return dict(n=len(records), by_role=metrics, joint_exact_match=exact / len(records),
                claim_match_ignoring_terminal_punctuation=claim_without_punctuation,
                evidence_exactly_predicted_as_reason=evidence_as_reason,
                missing=sum(row["source"] == "unavailable" for row in records)), records


def main():
    sys.path.insert(0, str(LOCAL / "python"))
    parser = argparse.ArgumentParser()
    parser.add_argument("--public", default=LOCAL / "public", type=Path)
    args = parser.parse_args()
    suites = [
        ("LOGIC", "fallacy", logic(args.public / "logic.csv"), ["ad_hominem", "false_dilemma"]),
        ("fallacy_synthetic", "fallacy", authored_fallacies(),
         ["ad_hominem", "false_dilemma", "slippery_slope", "straw_man", "none"]),
        ("SNLI", "consistency", snli(args.public / "snli.parquet"), ["consistent", "neutral", "contradiction"]),
        ("IAM", "mining", iam(args.public / "iam.zip"), None),
    ]
    metrics = {}
    with (HERE / "component-predictions.jsonl").open("w", encoding="utf-8") as handle:
        for name, component, cases, labels in suites:
            outputs = production("components", cases)["results"]
            if component == "mining":
                details, records = mining(cases, outputs)
            else:
                details, records = classified(cases, outputs, component, labels)
            metrics[name] = details
            for record in records:
                handle.write(json.dumps(dict(record, dataset=name), ensure_ascii=False) + "\n")
    metrics["source_sha256"] = {name: hash_file(args.public / name) for name in ("logic.csv", "snli.parquet", "iam.zip")}
    (HERE / "component-metrics.json").write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
