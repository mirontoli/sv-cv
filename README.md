# sv-cv

**Шӗветле-чӑвашла сӑмахсарӑм**
**Svensk-tjuvasjisk ordbok**

Anatoly Mironov started this Swedish–Chuvash dictionary in 2016 to translate directly between the two languages and preserve meanings that can be lost through an intermediate language.

## Dictionary data

The two UTF-8 JSON Lines files in [docs/data](docs/data) can be read independently of SharePoint. Each line contains one JSON object. Missing fields are omitted. All values are strings except the numeric relativeOrder.

- **words.jsonl** contains Swedish (sv), Chuvash (cv), notes (body), category and author.
- **sentences.jsonl** contains sv, cv, words, comment, source, relativeOrder and author. The source is the title as printed in the source list. Relative order applies within that source. The words field preserves free text.

To contribute, append one object per line to the appropriate file. Include both languages when available, credit the contributor in author and preserve spelling and diacritics. Escape line breaks inside strings as \n. Check permission to publish the text and review the diff before submitting a pull request.

## Development and hosting

Run `python3 -m http.server 3000 --directory docs --bind 127.0.0.1` from the repository root and visit http://127.0.0.1:3000/. No build or package installation is required.

The browser loads both JSONL files once and searches locally. Press / to focus search. Try Swedish and Chuvash words, punctuation, and the Meningar view. Expand rows to read notes. Use Ladda ner to download either dataset.

Open `/?kiosk=true&interval=600` for random words. The interval is in seconds. Use Pausa to pause and Nästa ord to advance.

When changing dictionary data, update the time element in docs/index.html to the latest content change date. The migration uses the latest source modification date.

## Deployment and history

Version 4.0 is live at [sv.chuvash.eu](https://sv.chuvash.eu/). GitHub Pages deploys directly from `/docs` on `main`, the only branch and the default. Keep `docs/CNAME`, HTTPS enforcement and `docs/.nojekyll` in place. The static site uses only the HTML, CSS, JavaScript and JSONL in that directory. The old branch tips survive as annotated tags `archive/master` and `archive/gh-pages`.

## Repeat the 4.0 migration

Use Python 3.10+ from the repository root. The scripts use the standard library. Normal dictionary edits go directly into `docs/data`. Replaying an older snapshot can omit later contributions, so compare the staged files before merging changes.

### Verify and convert offline

Use a private directory outside the checkout. The commands below assume an existing snapshot under `$HOME/sv-cv-private/raw` with SHA256SUMS and the three list directories. If using the original archive, verify its checksum first and extract it there. No credentials are needed.

```sh
private="$HOME/sv-cv-private"
python3 scripts/snapshot.py "$private/raw" --output "$private/review"
git diff --no-index docs/data "$private/review"
```

Omit `--output` to verify only. Verification checks raw JSON hashes, pagination, IDs, text encoding, attachment flags and source references. Compare the printed counts with the inventory for that snapshot. The 4.0 totals were 1,491 words, 345 sentences and one source. The converter copies source titles into sentences and sets author to `mirontoli`. Review notes, attribution, privacy and rights before publishing. Only the two reviewed JSONL files belong in `docs/data`.

### Optional fresh export

While the legacy site is accessible, supply a short-lived read-only Microsoft Graph bearer token as the secret `GRAPH_TOKEN` without the Bearer prefix. Restrict its destination to `graph.microsoft.com`. Set `GRAPH_SITE` locally to the Graph site ID or `hostname:/sites/path`. Use a new output directory for each run.

```sh
private="$HOME/sv-cv-private"
mkdir -p -m 700 "$private"
python3 -B scripts/export-sharepoint.py "$GRAPH_SITE" "$private/raw"
```

The exporter uses GET requests to inventory Swedish, Sentences and Sentence Sources, saves unmodified Graph response bodies and compares IDs, versions and fields with a second read. It exports current items only. It stops verification if attachments need separate preservation. Keep partial runs private and use only successful exports. Store a separate secure copy of the snapshot and checksums. Remove the temporary secret after use.

## License

See [LICENSE](LICENSE) for the MIT software license. Confirm reuse rights separately for dictionary content and quoted examples.

See [CHANGELOG.md](CHANGELOG.md) for migration history.
