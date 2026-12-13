import argparse
import shutil
from urllib.request import urlopen
from zipfile import ZipFile

from experiment import LOCAL, MODEL, REVISION


def download(url, path):
    if path.is_file():
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    partial = path.with_suffix(path.suffix + ".partial")
    print(f"Downloading {path.name}", flush=True)
    with urlopen(url, timeout=180) as response, partial.open("wb") as file:
        shutil.copyfileobj(response, file)
    partial.replace(path)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--public", action="store_true", help="Fetch the benchmark inputs as well")
    args = parser.parse_args()
    hub = f"https://huggingface.co/{MODEL}/resolve/{REVISION}"
    for name in ("config.json", "model.safetensors", "tokenizer.json", "tokenizer_config.json",
                 "special_tokens_map.json", "modules.json", "1_Pooling/config.json",
                 "sentence_bert_config.json", "config_sentence_transformers.json", "vocab.txt"):
        download(f"{hub}/{name}", LOCAL / "minilm" / name)
    nltk_base = "https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages"
    for name in ("corpora/wordnet.zip", "taggers/averaged_perceptron_tagger_eng.zip"):
        path = LOCAL / "nltk_data" / name
        download(f"{nltk_base}/{name}", path)
        if name.startswith("taggers"):
            with ZipFile(path) as archive:
                for member in archive.namelist():
                    if member.startswith("averaged_perceptron_tagger_eng/") and member.endswith(".json"):
                        (path.parent / path.stem).mkdir(exist_ok=True)
                        with (path.parent / path.stem / member.rsplit("/", 1)[1]).open("wb") as file:
                            file.write(archive.read(member))
    if args.public:
        folder = LOCAL / "public"
        touche = "https://huggingface.co/datasets/castorini/webis-touche2020-v3/resolve/main"
        for remote, local in (("queries.jsonl", "touche-queries.jsonl"), ("qrels/test.tsv", "touche-qrels.tsv"),
                              ("corpus.jsonl", "touche-corpus.jsonl")):
            download(f"{touche}/{remote}", folder / local)
        download("https://raw.githubusercontent.com/causalNLP/logical-fallacy/main/data/edu_test.csv", folder / "logic.csv")
        snli = "https://huggingface.co/datasets/stanfordnlp/snli/resolve/main/plain_text"
        download(f"{snli}/test-00000-of-00001.parquet", folder / "snli.parquet")
        download("https://codeload.github.com/LiyingCheng95/IAM/zip/refs/heads/main", folder / "iam.zip")


if __name__ == "__main__":
    main()
