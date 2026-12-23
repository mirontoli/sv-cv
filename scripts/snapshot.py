"""Verify a private sv-cv snapshot and optionally stage public JSONL offline."""

import argparse
import hashlib
import json
from pathlib import Path

LISTS = ("Swedish", "Sentences", "Sentence Sources")
REPO = Path(__file__).resolve().parents[1]


def new_directory(path):
    path = path.resolve()
    if path.is_relative_to(REPO):
        raise SystemExit("Choose a new private directory outside the checkout.")
    path.mkdir(mode=0o700)
    return path


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read_pages(folder, kind):
    files = sorted(folder.glob(f"{kind}-*.json"), key=lambda p: int(p.stem.split("-")[-1]))
    if not files:
        raise ValueError(f"Missing {kind} in {folder.name}")
    for number, path in enumerate(files, 1):
        page = json.loads(path.read_text(encoding="utf-8"))
        if path.name != f"{kind}-{number:03}.json" or bool(page.get("@odata.nextLink")) != (number < len(files)):
            raise ValueError(f"Incomplete pagination at {path.name}")
        yield from page["value"]


def verify(root):
    # The original manifest also covers private notes and scripts.
    hashes = {}
    for line in (root / "SHA256SUMS").read_text(encoding="utf-8").splitlines():
        checksum, name = line.split("  ", 1)
        if "/" in name and name.endswith(".json"):
            hashes[name] = checksum
    actual = {p.relative_to(root).as_posix(): digest(p) for p in root.glob("*/*.json")}
    if actual != hashes:
        raise ValueError("Missing, additional or changed raw JSON files")

    tables = {}
    for name in LISTS:
        folder = root / name.replace(" ", "-")
        metadata = json.loads((folder / "list.json").read_text(encoding="utf-8"))
        if metadata["displayName"] != name or not list(read_pages(folder, "columns")):
            raise ValueError(f"Invalid list metadata for {name}")
        rows = tables[name] = {}
        for item in read_pages(folder, "items"):
            fields = item["fields"]
            key = item["id"]
            if key in rows or fields["id"] != key:
                raise ValueError(f"Duplicate or inconsistent ID in {name}")
            if fields.get("Attachments") is not False:
                raise ValueError(f"Review attachments in {name} before conversion")
            text = json.dumps(fields, ensure_ascii=False, allow_nan=False)
            text.encode("utf-8")
            if "\ufffd" in text or "\\u0000" in text:
                raise ValueError(f"Check text encoding in {name}")
            rows[key] = fields
        if not rows:
            raise ValueError(f"Empty list: {name}")
        print(name, len(rows))

    for row in tables["Sentences"].values():
        key = row.get("SentenceSourceLookupId")
        if key is not None and not tables["Sentence Sources"].get(key, {}).get("Title"):
            raise ValueError("Unresolved sentence source")
    return tables


def convert(tables, output):
    words = [dict(sv=f["Title"], cv=f.get("cv"), body=f.get("Body"), category=f.get("Cat"))
             for f in tables["Swedish"].values()]
    sentences = []
    for fields in tables["Sentences"].values():
        row = {key: fields.get(key) for key in ("sv", "cv", "words", "comment")}
        source = fields.get("SentenceSourceLookupId")
        if source is not None:
            row["source"] = tables["Sentence Sources"][source]["Title"]
        row["relativeOrder"] = fields.get("RelativeOrder")
        sentences.append(row)

    output = new_directory(output)
    for name, rows in (("words", words), ("sentences", sentences)):
        with (output / f"{name}.jsonl").open("x", encoding="utf-8", newline="\n") as stream:
            for row in rows:
                public = {k: v for k, v in row.items() if v is not None}
                public["author"] = "mirontoli"
                print(json.dumps(public, ensure_ascii=False, separators=(",", ":")), file=stream)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("snapshot", type=Path)
    parser.add_argument("--output", type=Path, help="New directory for review copies")
    args = parser.parse_args()
    tables = verify(args.snapshot)
    if args.output:
        convert(tables, args.output)
